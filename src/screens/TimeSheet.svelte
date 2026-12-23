<script lang="ts">
  import { onMount } from "svelte"
  import { app } from "../lib/app.svelte"
  import { emojiOrLetter } from "../lib/emoji"
  import type { Recipe } from "../lib/recipes"
  import { router } from "../lib/router.svelte"
  import { timeChoices } from "../lib/time"

  let { recipe, onclose }: { recipe: Recipe; onclose: () => void } = $props()

  let dialog: HTMLDialogElement
  let title: HTMLHeadingElement
  // The finger that opened this may still be down, and lifting it must not
  // pick a time or close the sheet. Only a press that starts here counts.
  let pressed = false

  const choices = $derived(timeChoices(app.now))

  onMount(() => {
    dialog.showModal()
    title.focus()
  })

  function deliberate(event: MouseEvent) {
    // detail is 0 when a click comes from the keyboard.
    return pressed || event.detail === 0
  }

  function pick(event: MouseEvent, minutes: number) {
    if (!deliberate(event)) return
    dialog.close()
    void app.apply(recipe, minutes)
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby="sheet-title"
  {onclose}
  onpointerdown={() => (pressed = true)}
  oncontextmenu={(event) => event.preventDefault()}
  onclick={(event) => {
    if (event.target === dialog && deliberate(event)) dialog.close()
  }}
>
  <div class="content">
    <div class="head">
      <span class="glyph" aria-hidden="true">
        {emojiOrLetter(recipe.emoji_name)}
      </span>
      <h2 bind:this={title} id="sheet-title" class="dialog-title" tabindex="-1">{recipe.name} for how long?</h2>
    </div>
    <div class="pair">
      {#each choices as choice (choice.label)}
        <button class="choice" onclick={(event) => pick(event, choice.minutes)}>
          <span>{choice.label}</span>
          <small>{choice.detail}</small>
        </button>
      {/each}
    </div>
    <div class="pair">
      <button
        class="pill plain"
        onclick={(event) => {
          if (!deliberate(event)) return
          router.go(`/edit/${encodeURIComponent(recipe.id)}`)
        }}
      >
        Edit this recipe
      </button>
      <button
        class="pill plain"
        onclick={(event) => deliberate(event) && dialog.close()}
      >
        Cancel
      </button>
    </div>
  </div>
</dialog>

<style>
  .content {
    margin: -26px -20px calc(-1 * (var(--bottom) + 8px));
    padding: 26px 20px calc(var(--bottom) + 8px);
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .head h2 {
    min-width: 0;
    overflow-wrap: anywhere;
    outline: none;
  }
  .glyph {
    font-size: 34px;
    font-weight: 800;
  }
  .choice {
    min-height: 72px;
    padding: 10px;
    border-radius: 18px;
    background: var(--ground);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-size: 19px;
    font-weight: 700;
  }
  small {
    font-size: 14px;
    font-weight: 500;
  }
  .plain {
    background: none;
  }
</style>
