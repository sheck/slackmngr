import "fake-indexeddb/auto"
import { beforeEach, expect, test, vi } from "vitest"
import { DEFAULT_RECIPES } from "../src/lib/recipes"

const { app } = await import("../src/lib/app.svelte")

const lunch = DEFAULT_RECIPES[0]
const coffeeShop = DEFAULT_RECIPES[5]
const START = Date.UTC(2026, 11, 23, 20)
const NOW = START / 1000

let calls: string[]
let modes: string[]
let failOn: Record<string, string>
let profile: Record<string, unknown>
let snooze: number
let hours: { start: number; end: number } | null

function dndHours() {
  const window = snooze ? { start: NOW, end: snooze } : hours
  if (!window) return { dnd_enabled: false }
  return {
    dnd_enabled: true,
    next_dnd_start_ts: window.start,
    next_dnd_end_ts: window.end,
  }
}

async function fakeSlack(url: string, init: { body: URLSearchParams }) {
  const method = url.split("/").pop()!
  calls.push(method)
  modes.push(app.mode)
  const error = failOn[method]
  if (error === "offline") throw new TypeError("Failed to fetch")
  const reply = (body: object) => ({ status: 200, json: async () => body })
  if (error) return reply({ ok: false, error })
  const now = Math.floor(Date.now() / 1000)
  switch (method) {
    case "users.profile.set":
      profile = JSON.parse(init.body.get("profile")!)
      return reply({ ok: true, profile })
    case "users.profile.get":
      return reply({ ok: true, profile })
    case "dnd.setSnooze":
      snooze = now + Number(init.body.get("num_minutes")) * 60
      return reply({ ok: true, snooze_endtime: snooze })
    case "dnd.endSnooze":
      if (!snooze) return reply({ ok: false, error: "snooze_not_active" })
      snooze = 0
      return reply({ ok: true, ...dndHours() })
    case "dnd.info":
      return reply({
        ok: true,
        ...dndHours(),
        ...(snooze
          ? { snooze_enabled: true, snooze_endtime: snooze }
          : { snooze_enabled: false }),
      })
  }
  throw new Error(method)
}

beforeEach(async () => {
  vi.useFakeTimers({ now: START, toFake: ["Date", "setTimeout"] })
  vi.stubGlobal("fetch", fakeSlack)
  calls = []
  modes = []
  failOn = {}
  snooze = 0
  hours = null
  profile = { status_text: "", status_emoji: "", status_expiration: 0 }
  app.now = START
  app.toast = null
  app.recipes = DEFAULT_RECIPES
  app.token = "xoxp-test"
  await app.refresh()
  calls = []
})

test("a recipe with DND sets both, ending together", async () => {
  await app.apply(lunch)
  expect(snooze).toBe(NOW + 3600)
  expect(profile).toEqual({
    status_text: "Out to lunch",
    status_emoji: ":fork_and_knife:",
    status_expiration: NOW + 3600,
  })
  expect(app.mode).toBe("dnd")
  expect(app.activeId).toBe("lunch")
})

test("holding a recipe changes the time once and leaves the recipe alone", async () => {
  await app.apply(lunch, 120)
  expect(profile.status_expiration).toBe(NOW + 7200)
  expect(app.recipes[0].minutes).toBe(60)
})

test("a recipe without DND ends a snooze that's running", async () => {
  await app.apply(lunch)
  await app.apply(coffeeShop)
  expect(snooze).toBe(0)
  expect(app.mode).toBe("status")
})

test("DND started somewhere else is ended too", async () => {
  snooze = NOW + 3600
  await app.apply(coffeeShop)
  expect(snooze).toBe(0)

  snooze = NOW + 3600
  await app.clear()
  expect(snooze).toBe(0)
})

test("the recipe that was tapped lights up when two look the same", async () => {
  const long = { ...lunch, id: "long", minutes: 120 }
  app.recipes = [lunch, long]
  await app.apply(long)
  expect(app.activeId).toBe("long")
})

test("a failed refresh doesn't take Undo away", async () => {
  await app.apply(lunch)
  failOn["dnd.info"] = "offline"
  await app.refresh()
  expect(app.toast?.label).toBe("Undo")
})

test("undo puts back the last status and its DND", async () => {
  await app.apply(lunch)
  await app.apply(coffeeShop)
  app.runToast()
  await vi.waitFor(() => expect(app.toast?.message).toBe("Undone"))
  expect(profile.status_text).toBe("Out to lunch")
  expect(profile.status_expiration).toBe(NOW + 3600)
  expect(snooze).toBe(NOW + 3600)
})

test("clear ends both", async () => {
  await app.apply(lunch)
  await app.clear()
  expect(snooze).toBe(0)
  expect(profile.status_text).toBe("")
  expect(app.mode).toBe("off")
})

test("the color changes once, however many requests a change takes", async () => {
  await app.apply(lunch)
  modes = []
  await app.clear()
  expect(modes).toEqual(["dnd", "dnd"])

  modes = []
  await app.apply(lunch)
  expect(modes).toEqual(["off", "off"])
})

test("a snooze isn't mistaken for scheduled DND once it's cleared", async () => {
  await app.apply(lunch)
  await app.refresh()
  await app.clear()
  expect(app.scheduledUntil).toBe(0)
  expect(app.mode).toBe("off")
})

test("clearing inside scheduled DND hours still shows them", async () => {
  hours = { start: NOW - 3600, end: NOW + 7200 }
  await app.apply(lunch)
  await app.refresh()
  await app.clear()
  expect(app.scheduledUntil).toBe(NOW + 7200)
  expect(app.mode).toBe("dnd")
})

test("ending DND keeps the status", async () => {
  await app.apply(lunch)
  await app.endDnd()
  expect(snooze).toBe(0)
  expect(app.status?.text).toBe("Out to lunch")
  expect(app.mode).toBe("status")
})

test("more time moves both ends", async () => {
  await app.apply(lunch)
  vi.setSystemTime(START + 20_000)
  await app.extend(15)
  await app.extend(15)
  expect(snooze).toBeGreaterThan(NOW + 5300)
  expect(profile.status_expiration).toBe(snooze)
})

test("when only the status fails, the screen says DND is on, and Retry finishes", async () => {
  failOn["users.profile.set"] = "offline"
  await app.apply(lunch)
  expect(app.mode).toBe("dnd")
  expect(app.status).toBeNull()
  expect(app.toast).toMatchObject({
    message: "Slack didn't respond",
    label: "Retry",
  })
  failOn = {}
  app.runToast()
  await vi.waitFor(() => expect(app.status?.text).toBe("Out to lunch"))

  await vi.waitFor(() => expect(app.toast?.label).toBe("Undo"))
  app.runToast()
  await vi.waitFor(() => expect(app.toast?.message).toBe("Undone"))
  expect(app.mode).toBe("off")
})

test("a failed DND end is reported while the snooze is still running", async () => {
  await app.apply(lunch)
  failOn["dnd.endSnooze"] = "snooze_end_failed"
  await app.endDnd()
  expect(app.toast?.label).toBe("Retry")
  expect(app.mode).toBe("dnd")
})

test("a status that has run out goes away without asking Slack", async () => {
  await app.apply(lunch)
  app.now = START + 3601_000
  expect(app.mode).toBe("off")
  expect(app.status).toBeNull()
})

test("a rejected token is never saved, and a saved one is never thrown away", async () => {
  failOn["users.profile.get"] = "invalid_auth"
  await expect(app.signIn("xoxp-bad")).rejects.toThrow("invalid_auth")
  expect(app.token).toBe("xoxp-test")
  await app.refresh()
  expect(app.token).toBe("xoxp-test")
  expect(app.toast?.label).toBe("Fix")
})

test("text Slack has escaped is shown and matched as written", async () => {
  const recipe = { ...lunch, id: "a", text: "Lunch & errands" }
  app.recipes = [recipe]
  profile = {
    status_text: "Lunch &amp; errands",
    status_emoji: recipe.emoji_name,
    status_expiration: 0,
  }
  await app.refresh()
  expect(app.status?.text).toBe("Lunch & errands")
  expect(app.activeId).toBe("a")
})

test("importing a file that isn't recipes changes nothing", async () => {
  await app.importRecipes(new File(["not json"], "a.json"))
  await app.importRecipes(new File(["{}"], "a.json"))
  expect(app.recipes).toBe(DEFAULT_RECIPES)
})
