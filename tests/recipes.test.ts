import { expect, test } from "vitest"
import { emojiFor, emojiOrLetter, replaceCodes, toCode } from "../src/lib/emoji"
import {
  blankRecipe,
  DEFAULT_RECIPES,
  readImport,
  recipeProblem,
  repairRecipes,
} from "../src/lib/recipes"

const saved = {
  id: "1666650000000",
  name: "Long lunch",
  emoji_name: ":partyparrot:",
  text: "Lunch & errands",
  minutes: 120,
  dnd: true,
}

test("recipes saved by version 1 come back unchanged", () => {
  expect(repairRecipes([saved, ...DEFAULT_RECIPES])).toEqual([
    saved,
    ...DEFAULT_RECIPES,
  ])
})

test("fields this version doesn't know are kept", () => {
  expect(repairRecipes([{ ...saved, color: "red" }])).toEqual([
    { ...saved, color: "red" },
  ])
})

test("missing minutes, missing ids and repeated ids are repaired", () => {
  const { minutes: _, ...noMinutes } = saved
  const recipes = repairRecipes([noMinutes, saved, { name: "Walk" }])!
  expect(recipes[0]).toEqual({ ...saved, minutes: 0 })
  expect(new Set(recipes.map((r) => r.id)).size).toBe(3)
  expect(recipes[2]).toMatchObject({ name: "Walk", text: "", dnd: false })
})

test("one unreadable saved recipe doesn't cost the others", () => {
  const recipes = repairRecipes([saved, null, { id: "b", minutes: 5 }])
  expect(recipes[0]).toEqual(saved)
  expect(recipes[1]).toMatchObject({ id: "b", name: "Untitled", minutes: 5 })
  expect(recipes).toHaveLength(2)
})

test.each([undefined, null, "text", {}, [1], [null], [{ a: 1 }]])(
  "%j isn't a list of recipes",
  (value) => expect(readImport(value)).toBeNull()
)

test("a recipe needs a name, a time, and something to show", () => {
  expect(recipeProblem(blankRecipe())).toMatch(/name/)
  expect(recipeProblem({ ...saved, minutes: 0 })).toMatch(/time/)
  expect(recipeProblem({ ...saved, text: "", emoji_name: "" })).toMatch(/text/)
  expect(recipeProblem(saved)).toBeNull()
})

test("emoji codes become emoji, and unknown ones become a letter", () => {
  expect(emojiFor(":fork_and_knife:")).toBe("🍴")
  expect(emojiFor("wave")).toBe("👋")
  expect(emojiFor(":wave::skin-tone-3:")).toBe("👋🏼")
  expect(emojiFor("☕")).toBe("☕")
  expect(emojiFor("👋🏼")).toBe("👋🏼")
  expect(emojiFor(":partyparrot:")).toBeNull()
  expect(emojiOrLetter(":partyparrot:")).toBe("P")
  expect(emojiOrLetter("")).toBe("")
  expect(replaceCodes("Back at 3:30 :wave: :nope:")).toBe(
    "Back at 3:30 👋 :nope:"
  )
})

test("typed emoji are saved as Slack codes", () => {
  expect(toCode("🍴")).toBe(":fork_and_knife:")
  expect(toCode(" wave ")).toBe(":wave:")
  expect(toCode("👋🏼")).toBe(":wave::skin-tone-3:")
  expect(toCode(":wave::skin-tone-3:")).toBe(":wave::skin-tone-3:")
  expect(toCode("")).toBe("")
})
