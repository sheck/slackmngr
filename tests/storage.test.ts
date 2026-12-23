import "fake-indexeddb/auto"
import { beforeEach, expect, test } from "vitest"
import { DEFAULT_RECIPES } from "../src/lib/recipes"
import { load, saveRecipes, saveToken } from "../src/lib/storage"

// These tests use IndexedDB directly, because the names are the promise: they
// are where version 1 left everyone's token and recipes.
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("keyval-store")
    request.onupgradeneeded = () => request.result.createObjectStore("keyval")
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function run<T>(work: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const request = work(
      db.transaction("keyval", "readwrite").objectStore("keyval")
    )
    request.onsuccess = () => {
      db.close()
      resolve(request.result)
    }
    request.onerror = () => reject(request.error)
  })
}

const mine = [{ ...DEFAULT_RECIPES[0], id: "x", name: "Long lunch" }]

beforeEach(async () => {
  await run((store) => store.clear())
})

test("a new install gets the default recipes and no token", async () => {
  expect(await load()).toEqual({ token: "", recipes: DEFAULT_RECIPES })
})

test("version 1's token and recipes are read from where it left them", async () => {
  await run((store) => store.put("xoxp-old", "slackmngr.token"))
  await run((store) => store.put(mine, "slackmngr.recipes"))
  expect(await load()).toEqual({ token: "xoxp-old", recipes: mine })
})

test("changes are saved to the same place", async () => {
  await saveToken("xoxp-new")
  await saveRecipes(mine)
  expect(await run((store) => store.get("slackmngr.token"))).toBe("xoxp-new")
  expect(await run((store) => store.get("slackmngr.recipes"))).toEqual(mine)
})
