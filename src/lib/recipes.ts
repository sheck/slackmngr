import { toCode } from "./emoji"

/**
 * This shape is saved on people's devices and in their exported files, and has
 * been since 1.0. Only ever add optional fields to it.
 */
export type Recipe = {
  id: string
  name: string
  emoji_name: string
  text: string
  minutes: number
  dnd: boolean
}

export const DEFAULT_RECIPES: Recipe[] = [
  {
    id: "lunch",
    name: "Lunch",
    emoji_name: ":fork_and_knife:",
    text: "Out to lunch",
    minutes: 60,
    dnd: true,
  },
  {
    id: "break",
    name: "Break",
    emoji_name: ":coffee:",
    text: "On a break",
    minutes: 30,
    dnd: true,
  },
  {
    id: "out-of-office",
    name: "Out of office",
    emoji_name: ":no_entry:",
    text: "Out of office",
    minutes: 720,
    dnd: true,
  },
  {
    id: "sick",
    name: "Sick",
    emoji_name: ":face_with_thermometer:",
    text: "Out sick",
    minutes: 720,
    dnd: true,
  },
  {
    id: "relocating",
    name: "Relocating",
    emoji_name: ":bus:",
    text: "Relocating",
    minutes: 30,
    dnd: false,
  },
  {
    id: "coffee-shop",
    name: "Coffee shop",
    emoji_name: ":computer:",
    text: "Working from coffee shop",
    minutes: 720,
    dnd: false,
  },
]

export function blankRecipe(): Recipe {
  return {
    id: newId(),
    name: "",
    emoji_name: ":wave:",
    text: "",
    minutes: 60,
    dnd: true,
  }
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

const asText = (value: unknown) => (value == null ? "" : String(value))

const isObject = (item: unknown): item is Record<string, unknown> =>
  item !== null && typeof item === "object" && !Array.isArray(item)

/** Null if the file isn't a list of recipes. */
export function readImport(value: unknown): Recipe[] | null {
  if (!Array.isArray(value)) return null
  const areRecipes = value.every(
    (item) => isObject(item) && ("name" in item || "text" in item)
  )
  return areRecipes ? repairRecipes(value) : null
}

/**
 * Version 1 could save a recipe with no minutes, and it imported whatever JSON
 * it was given, so a device can hold odd recipes. This keeps all it can.
 */
export function repairRecipes(value: unknown): Recipe[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const recipes: Recipe[] = []
  for (const item of value.filter(isObject)) {
    let id = asText(item.id)
    if (!id || seen.has(id)) id = newId()
    seen.add(id)
    const minutes = Math.round(Number(item.minutes))
    recipes.push({
      ...item,
      id,
      name: asText(item.name) || asText(item.text) || "Untitled",
      emoji_name: asText(item.emoji_name),
      text: asText(item.text),
      minutes: minutes > 0 ? minutes : 0,
      dnd: Boolean(item.dnd),
    })
  }
  return recipes
}

export function recipeProblem(recipe: Recipe): string | null {
  if (!recipe.name.trim()) return "Give the button a name."
  if (!recipe.text.trim() && !toCode(recipe.emoji_name))
    return "Add a status text or an emoji."
  if (!(recipe.minutes >= 1)) return "Set a time of at least 1 minute."
  return null
}
