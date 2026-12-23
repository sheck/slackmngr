<script lang="ts">
  import { untrack } from "svelte"
  import { app } from "../lib/app.svelte"
  import { emojiFor, emojiOrLetter, toCode } from "../lib/emoji"
  import Icon from "../lib/Icon.svelte"
  import { blankRecipe, recipeProblem } from "../lib/recipes"
  import { router } from "../lib/router.svelte"
  import { span } from "../lib/time"
  import EmojiPicker from "./EmojiPicker.svelte"

  let { id }: { id: string } = $props()

  const TIMES = [30, 60, 120]
  const original = untrack(() => app.recipes.find((r) => r.id === id))
  const draft = $state({ ...(original ?? blankRecipe()) })
  let other = $state(!TIMES.includes(draft.minutes))
  let picking = $state(false)
  let problem = $state<string | null>(null)

  // Someone may land here from an old link, or after deleting the recipe.
  if (!original && untrack(() => id) !== "new") router.replace("/edit")

  async function save(event: SubmitEvent) {
    event.preventDefault()
    const recipe = {
      ...$state.snapshot(draft),
      name: draft.name.trim(),
      text: draft.text.trim(),
      emoji_name: toCode(draft.emoji_name),
      minutes: Math.round(Number(draft.minutes)),
    }
    problem = recipeProblem(recipe)
    if (problem) return
    await app.saveRecipe(recipe)
    router.replace("/edit")
  }

  async function remove() {
    if (original) await app.deleteRecipe(original)
    router.replace("/edit")
  }
</script>

<main class="screen">
  <header>
    <button
      class="icon-button back"
      aria-label="Back without saving"
      onclick={() => router.replace("/edit")}
    >
      <Icon name="back" />
    </button>
    <h1 class="title">{original ? "Edit recipe" : "New recipe"}</h1>
  </header>

  <form onsubmit={save} oninput={() => (problem = null)} novalidate>
    <div class="emoji-row">
      <div class="field">
        <span class="label">Emoji</span>
        <button
          type="button"
          class="emoji"
          aria-label="Choose an emoji"
          onclick={() => (picking = true)}
        >
          {emojiOrLetter(draft.emoji_name)}
        </button>
      </div>
      <div class="field grow">
        <label class="label" for="code">Or type its Slack code</label>
        <input
          id="code"
          class="input"
          bind:value={draft.emoji_name}
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
        />
        <span class="hint">
          {#if draft.emoji_name.trim() && !emojiFor(draft.emoji_name)}
            Not a standard emoji. It works if your workspace has it.
          {:else}
            Your workspace's custom emoji work here too.
          {/if}
        </span>
      </div>
    </div>

    <div class="field">
      <label class="label" for="name">Button name</label>
      <input id="name" class="input" bind:value={draft.name} />
    </div>

    <div class="field">
      <label class="label" for="text">Status text in Slack</label>
      <input
        id="text"
        class="input"
        bind:value={draft.text}
        maxlength="100"
      />
    </div>

    <fieldset class="field">
      <legend class="label">Time</legend>
      <div class="times">
        {#each TIMES as minutes (minutes)}
          <button
            type="button"
            aria-pressed={!other && draft.minutes === minutes}
            onclick={() => {
              other = false
              draft.minutes = minutes
            }}
          >
            {span(minutes)}
          </button>
        {/each}
        <button
          type="button"
          aria-pressed={other}
          onclick={() => (other = true)}
        >
          Other
        </button>
      </div>
      {#if other}
        <label class="minutes">
          <input
            class="input"
            type="number"
            inputmode="numeric"
            min="1"
            bind:value={draft.minutes}
          />
          minutes{#if draft.minutes >= 60}, or {span(
              Math.round(draft.minutes)
            )}{/if}
        </label>
      {/if}
    </fieldset>

    <label class={["dnd", { on: draft.dnd }]}>
      Pause notifications (DND)
      <input type="checkbox" bind:checked={draft.dnd} />
    </label>

    <div class="end">
      {#if problem}<p class="error" role="alert">{problem}</p>{/if}
      <button class="primary">Save</button>
      {#if original && app.recipes.length > 1}
        <button type="button" class="danger" onclick={remove}>
          Delete recipe
        </button>
      {/if}
    </div>
  </form>
</main>

{#if picking}
  <EmojiPicker
    onpick={(code) => (draft.emoji_name = code)}
    onclose={() => (picking = false)}
  />
{/if}

<style>
  .back {
    margin-left: -12px;
  }
  form {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .emoji-row {
    display: flex;
    gap: 14px;
  }
  .grow {
    flex: 1;
  }
  .emoji {
    width: 104px;
    height: 104px;
    border-radius: 24px;
    background: var(--card);
    font-size: 48px;
    font-weight: 800;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    padding: 0 0 6px;
  }
  .times {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .times button {
    height: 48px;
    border-radius: 16px;
    background: var(--card);
    font-size: 16px;
    font-weight: 700;
  }
  .times button[aria-pressed="true"] {
    background: var(--ink);
    color: var(--ground);
  }
  .minutes {
    margin-top: 2px;
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 17px;
  }
  .minutes input {
    width: 112px;
  }
  .dnd {
    min-height: 60px;
    padding: 0 16px;
    border-radius: 20px;
    background: var(--card);
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 17px;
    font-weight: 700;
  }
  .dnd.on {
    background: #1d2255;
    color: #f5f4ff;
  }
  .dnd input {
    width: 26px;
    height: 26px;
    accent-color: #ffc93c;
  }
  .end {
    margin-top: auto;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
