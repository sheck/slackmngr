<script lang="ts">
  import { app } from "./lib/app.svelte"
  import { router } from "./lib/router.svelte"
  import Toast from "./lib/Toast.svelte"
  import EditRecipe from "./screens/EditRecipe.svelte"
  import Home from "./screens/Home.svelte"
  import Login from "./screens/Login.svelte"
  import Recipes from "./screens/Recipes.svelte"
  import Settings from "./screens/Settings.svelte"

  // These paths are the ones version 1 used, plus /edit/<id>.
  const screen = $derived.by(() => {
    const { path } = router
    if (path === "/settings") return "settings"
    if (path === "/edit") return "recipes"
    if (path.startsWith("/edit/")) return "edit"
    return app.token ? "home" : "login"
  })
  const editId = $derived.by(() => {
    const id = router.path.slice("/edit/".length)
    try {
      return decodeURIComponent(id)
    } catch {
      return id
    }
  })

  // The bar around an installed app should match the screen.
  $effect(() => {
    void [screen, app.mode, app.ready]
    const color =
      screen === "login" && app.ready
        ? "#ffc93c"
        : getComputedStyle(
            document.querySelector("[data-mode]") ?? document.documentElement
          ).getPropertyValue("--bg")
    document.body.style.background = color
    document
      .querySelector('meta[name="theme-color"]')!
      .setAttribute("content", color.trim())
  })
</script>

{#if app.ready}
  {#if screen === "home"}
    <Home />
  {:else if screen === "login"}
    <Login />
  {:else if screen === "settings"}
    <Settings />
  {:else if screen === "recipes"}
    <Recipes />
  {:else}
    {#key editId}
      <EditRecipe id={editId} />
    {/key}
  {/if}
  <Toast />
{/if}
