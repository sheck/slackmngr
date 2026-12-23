import { getMany, set } from "idb-keyval"
import { DEFAULT_RECIPES, repairRecipes, type Recipe } from "./recipes"

// Version 1 saved to these same keys, in idb-keyval's default database.
// Changing them would sign everyone out and lose their recipes.
const TOKEN = "slackmngr.token"
const RECIPES = "slackmngr.recipes"

export async function load() {
  const [token, saved] = await getMany([TOKEN, RECIPES])
  const recipes = repairRecipes(saved)
  return {
    token: typeof token === "string" ? token : "",
    recipes: recipes.length ? recipes : DEFAULT_RECIPES,
  }
}

export const saveToken = (token: string) => set(TOKEN, token)
export const saveRecipes = (recipes: Recipe[]) => set(RECIPES, recipes)
