<script lang="ts">
  import { app } from "../lib/app.svelte"
  import { emojiOrLetter } from "../lib/emoji"
  import Icon from "../lib/Icon.svelte"
  import type { Recipe } from "../lib/recipes"
  import { router } from "../lib/router.svelte"
  import { span } from "../lib/time"

  let list: HTMLUListElement
  let file: HTMLInputElement
  let dragging = $state<string | null>(null)
  let draft = $state.raw<Recipe[] | null>(null)
  const recipes = $derived(draft ?? app.recipes)

  function reorder(from: number, to: number) {
    const next = [...recipes]
    next.splice(to, 0, ...next.splice(from, 1))
    return next
  }

  function grab(event: PointerEvent, id: string) {
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    dragging = id
    draft = app.recipes
  }

  function drag(event: PointerEvent) {
    if (!dragging) return
    const from = recipes.findIndex((r) => r.id === dragging)
    const middle = (row: Element) => {
      const { top, height } = row.getBoundingClientRect()
      return top + height / 2
    }
    const others = [...list.children].filter((_, i) => i !== from)
    const to = others.filter((row) => middle(row) < event.clientY).length
    if (to !== from) draft = reorder(from, to)
  }

  async function drop() {
    if (!dragging) return
    dragging = null
    if (draft) await app.saveRecipes(draft)
    draft = null
  }

  function nudge(event: KeyboardEvent, index: number) {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    const to = index + step
    if (to < 0 || to >= recipes.length) return
    const handle = event.currentTarget as HTMLElement
    void app.saveRecipes(reorder(index, to)).then(() => handle.focus())
  }

  function chosen() {
    const picked = file.files?.[0]
    if (picked) void app.importRecipes(picked)
    file.value = ""
  }
</script>

<main class="screen">
  <header>
    <button
      class="icon-button back"
      aria-label="Back"
      onclick={() => router.go("/settings")}
    >
      <Icon name="back" />
    </button>
    <h1 class="title">Recipes</h1>
  </header>

  <ul class="card" bind:this={list}>
    {#each recipes as recipe, index (recipe.id)}
      <li class={{ dragging: dragging === recipe.id }}>
        <button
          class="grip"
          aria-label="Move {recipe.name}. Use the up and down arrow keys."
          onpointerdown={(event) => grab(event, recipe.id)}
          onpointermove={drag}
          onpointerup={drop}
          onpointercancel={drop}
          onkeydown={(event) => nudge(event, index)}
        >
          <Icon name="grip" size={20} />
        </button>
        <a href="#/edit/{encodeURIComponent(recipe.id)}">
          <span class="glyph" aria-hidden="true">
            {emojiOrLetter(recipe.emoji_name)}
          </span>
          <span class="name">
            {recipe.name}
            <small>
              {recipe.minutes ? span(recipe.minutes) : "No time set"}{recipe.dnd
                ? ", DND"
                : ""}
            </small>
          </span>
          <Icon name="next" size={20} />
        </a>
      </li>
    {/each}
  </ul>

  <button class="primary" onclick={() => router.go("/edit/new")}>
    Add a recipe
  </button>
  <div class="pair">
    <button class="pill" onclick={() => file.click()}>Import</button>
    <button class="pill" onclick={() => app.exportRecipes()}>Export</button>
  </div>
  <input
    bind:this={file}
    type="file"
    accept=".json,application/json"
    hidden
    onchange={chosen}
  />
  <button class="danger" onclick={app.resetRecipes}>Reset to defaults</button>
</main>

<style>
  .back {
    margin-left: -12px;
  }
  li {
    display: flex;
    align-items: center;
    min-height: 68px;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  .dragging {
    background: var(--soft);
  }
  .grip {
    flex: none;
    width: 48px;
    height: 68px;
    display: grid;
    place-items: center;
    color: var(--muted);
    cursor: grab;
    touch-action: none;
  }
  .grip:focus-visible,
  a:focus-visible {
    outline-offset: -3px;
  }
  a {
    flex: 1;
    min-width: 0;
    min-height: 68px;
    padding-right: 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-decoration: none;
  }
  .glyph {
    width: 36px;
    text-align: center;
    font-size: 28px;
    font-weight: 800;
  }
  .name {
    flex: 1;
    min-width: 0;
    font-size: 17px;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    font-weight: 500;
    color: var(--muted);
  }
</style>
