import { emojiFor } from "./emoji"
import { DEFAULT_RECIPES, readImport, type Recipe } from "./recipes"
import {
  describeError,
  isTokenError,
  slack,
  type SlackDnd,
  type SlackStatus,
} from "./slack"
import * as storage from "./storage"
import { span } from "./time"

type Snapshot = { status: SlackStatus; dnd: SlackDnd }
type Toast = { message: string; label?: string; action?: () => void }

const EMPTY: SlackStatus = { text: "", emoji: "", until: 0 }
const seconds = () => Math.floor(Date.now() / 1000)

class App {
  ready = $state(false)
  token = $state("")
  recipes = $state.raw<Recipe[]>([])
  now = $state(Date.now())
  toast = $state.raw<Toast | null>(null)
  update = $state.raw<(() => void) | null>(null)
  slack = $state.raw<Snapshot | null>(null)
  unreachable = $state(false)
  busy = $state<string | null>(null)
  lastApplied = $state<string | null>(null)

  status = $derived.by(() => {
    const status = this.slack?.status
    if (!status || (!status.text && !status.emoji)) return null
    if (status.until && status.until * 1000 <= this.now) return null
    return status
  })
  snoozeUntil = $derived.by(() => {
    const until = this.slack?.dnd.snoozeUntil ?? 0
    return until * 1000 > this.now ? until : 0
  })
  /** When Slack's own daily DND hours end, if we're inside them. */
  scheduledUntil = $derived.by(() => {
    const hours = this.slack?.dnd.schedule
    if (!hours || hours.start * 1000 > this.now) return 0
    return hours.end * 1000 > this.now ? hours.end : 0
  })
  mode = $derived.by((): "off" | "status" | "dnd" => {
    if (this.snoozeUntil || this.scheduledUntil) return "dnd"
    return this.status ? "status" : "off"
  })
  activeId = $derived.by(() => {
    const { status } = this
    if (!status) return null
    const glyph = (code: string) => emojiFor(code) ?? code
    const matches = this.recipes.filter(
      (r) =>
        r.text === status.text && glyph(r.emoji_name) === glyph(status.emoji)
    )
    const tapped = matches.find((r) => r.id === this.lastApplied)
    return (tapped ?? matches[0])?.id ?? null
  })

  #toastTimer: ReturnType<typeof setTimeout> | undefined
  #changes = 0
  #answers: Partial<Snapshot> = {}

  async start() {
    try {
      const saved = await storage.load()
      this.token = saved.token
      this.recipes = saved.recipes
    } catch {
      this.recipes = DEFAULT_RECIPES
      this.say("Couldn't read what's saved on this device")
    }
    this.ready = true
    void this.refresh()
    setInterval(() => {
      const snoozed = this.snoozeUntil
      this.now = Date.now()
      if (snoozed && !this.snoozeUntil) void this.refresh()
    }, 5_000)
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return
      this.now = Date.now()
      void this.refresh()
    })
    window.addEventListener("online", () => void this.refresh())
  }

  say(message: string, label?: string, action?: () => void) {
    clearTimeout(this.#toastTimer)
    this.toast = { message, label, action }
    this.#toastTimer = setTimeout(() => (this.toast = null), 6_000)
  }

  fail(error: unknown, retry: () => void) {
    clearTimeout(this.#toastTimer)
    const token = isTokenError(error)
    this.toast = {
      message: describeError(error),
      label: token ? "Fix" : "Retry",
      action: token ? () => (location.hash = "#/settings") : retry,
    }
  }

  runToast() {
    const action = this.toast?.action
    clearTimeout(this.#toastTimer)
    this.toast = null
    action?.()
  }

  refresh = async () => {
    if (!this.token || this.busy) return
    const { token } = this
    const changes = this.#changes
    try {
      const [status, dnd] = await Promise.all([
        slack.getStatus(token),
        slack.getDnd(token),
      ])
      if (changes !== this.#changes || token !== this.token) return
      this.slack = { status, dnd }
      this.unreachable = false
    } catch (error) {
      if (changes !== this.#changes || token !== this.token) return
      this.unreachable = !this.slack
      if (!this.toast) this.fail(error, this.refresh)
    }
  }

  async #change(
    what: string,
    message: string,
    work: (token: string) => Promise<void>,
    canUndo = true,
    before = this.slack
  ) {
    if (this.busy) return
    clearTimeout(this.#toastTimer)
    this.toast = null
    this.busy = what
    this.#changes++
    this.#answers = {}
    try {
      await work(this.token)
      this.now = Date.now()
      this.unreachable = false
      if (canUndo && before) this.say(message, "Undo", () => this.#undo(before))
      else this.say(message)
    } catch (error) {
      this.fail(
        error,
        () => void this.#change(what, message, work, canUndo, before)
      )
    } finally {
      this.#showAnswers()
      this.busy = null
    }
  }

  #showAnswers() {
    const current = this.slack ?? {
      status: EMPTY,
      dnd: { snoozeUntil: 0, schedule: null },
    }
    this.slack = { ...current, ...this.#answers }
  }

  async #setStatus(token: string, status: SlackStatus) {
    this.#answers.status = await slack.setStatus(token, status)
  }

  async #snooze(token: string, minutes: number) {
    const snoozeUntil = await slack.snooze(token, minutes)
    this.#answers.dnd = {
      schedule: this.slack?.dnd.schedule ?? null,
      snoozeUntil,
    }
    return snoozeUntil
  }

  async #endSnooze(token: string) {
    const ended = this.snoozeUntil
    const { schedule } = await slack.endSnooze(token)
    const isEnded = schedule && Math.abs(schedule.end - ended) < 60
    this.#answers.dnd = { schedule: isEnded ? null : schedule, snoozeUntil: 0 }
  }

  apply = (recipe: Recipe, minutes = recipe.minutes) =>
    this.#change(
      recipe.id,
      `${recipe.name} is on for ${span(minutes)}`,
      async (token) => {
        // DND goes first so the status can end at the same moment.
        this.lastApplied = recipe.id
        if (!recipe.dnd) await this.#endSnooze(token)
        const until = recipe.dnd
          ? await this.#snooze(token, minutes)
          : seconds() + minutes * 60
        await this.#setStatus(token, {
          text: recipe.text,
          emoji: recipe.emoji_name,
          until,
        })
      }
    )

  clear = () =>
    this.#change("status", "Status and DND cleared", async (token) => {
      await this.#endSnooze(token)
      await this.#setStatus(token, EMPTY)
    })

  endDnd = () =>
    this.#change("status", "DND ended", (token) => this.#endSnooze(token))

  extend = (minutes: number) => {
    const { status, snoozeUntil } = this
    const more = (until: number) => until + minutes * 60
    const together =
      status && snoozeUntil && Math.abs(status.until - snoozeUntil) < 60
    return this.#change("status", `Added ${span(minutes)}`, async (token) => {
      const snoozed =
        snoozeUntil && (await this.#snoozeUntil(token, more(snoozeUntil)))
      if (status?.until) {
        const until = together ? snoozed : more(status.until)
        await this.#setStatus(token, { ...status, until })
      }
    })
  }

  #snoozeUntil(token: string, until: number) {
    return this.#snooze(
      token,
      Math.max(1, Math.round((until - seconds()) / 60))
    )
  }

  #undo = ({ status, dnd }: Snapshot) =>
    this.#change(
      "status",
      "Undone",
      async (token) => {
        const over = (until: number) => until > 0 && until <= seconds()
        if (dnd.snoozeUntil && !over(dnd.snoozeUntil))
          await this.#snoozeUntil(token, dnd.snoozeUntil)
        else await this.#endSnooze(token)
        await this.#setStatus(token, over(status.until) ? EMPTY : status)
      },
      false
    )

  async signIn(input: string) {
    const token = input.trim()
    const [status, dnd] = await Promise.all([
      slack.getStatus(token),
      slack.getDnd(token),
    ])
    await storage.saveToken(token)
    this.slack = { status, dnd }
    this.unreachable = false
    this.toast = null
    this.token = token
  }

  async signOut() {
    await storage.saveToken("")
    this.token = ""
    this.slack = null
    this.toast = null
  }

  async saveRecipes(recipes: Recipe[]) {
    await storage.saveRecipes(recipes)
    this.recipes = recipes
  }

  async #replaceRecipes(recipes: Recipe[], message: string) {
    const before = this.recipes
    await this.saveRecipes(recipes)
    this.say(message, "Undo", () => void this.saveRecipes(before))
  }

  saveRecipe(recipe: Recipe) {
    const exists = this.recipes.some((r) => r.id === recipe.id)
    return this.saveRecipes(
      exists
        ? this.recipes.map((r) => (r.id === recipe.id ? recipe : r))
        : [...this.recipes, recipe]
    )
  }

  deleteRecipe = (recipe: Recipe) =>
    this.#replaceRecipes(
      this.recipes.filter((r) => r.id !== recipe.id),
      `${recipe.name} deleted`
    )

  resetRecipes = () =>
    this.#replaceRecipes(DEFAULT_RECIPES, "Recipes reset to defaults")

  async importRecipes(file: File) {
    let recipes: Recipe[] | null = null
    try {
      recipes = readImport(JSON.parse(await file.text()))
    } catch {
      recipes = null
    }
    if (!recipes?.length) return this.say("That isn't a slackmngr recipe file")
    const count = `${recipes.length} recipe${recipes.length === 1 ? "" : "s"}`
    await this.#replaceRecipes(recipes, `Imported ${count}`)
  }

  exportRecipes() {
    const blob = new Blob([JSON.stringify(this.recipes)], {
      type: "application/json",
    })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = "slackmngr-recipes.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  }
}

export const app = new App()
