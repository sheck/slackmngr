<script lang="ts">
  import { app } from "../lib/app.svelte"
  import { emojiOrLetter, replaceCodes } from "../lib/emoji"
  import Icon from "../lib/Icon.svelte"
  import type { Recipe } from "../lib/recipes"
  import { router } from "../lib/router.svelte"
  import { clock, minutesUntil, span } from "../lib/time"
  import TimeSheet from "./TimeSheet.svelte"

  const HOLD_MS = 450

  let held = $state.raw<Recipe | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let start = { x: 0, y: 0 }
  let skipClick = false

  const heading = $derived.by(() => {
    if (app.status) return replaceCodes(app.status.text) || "Status set"
    if (app.unreachable) return "Can't reach Slack"
    return app.slack ? "No status set" : "Checking Slack"
  })

  const ends = (epoch: number) =>
    `Until ${clock(epoch, app.now)}, ${span(minutesUntil(epoch, app.now))} left`

  const statusLine = $derived.by(() => {
    if (!app.status) return ""
    return app.status.until ? ends(app.status.until) : "Until you clear it"
  })

  const dndLine = $derived.by(() => {
    if (!app.slack) return app.unreachable ? "Your recipes are still here." : ""
    const until = app.snoozeUntil || app.scheduledUntil
    if (!until) {
      return app.status ? "Notifications are still on." : "Notifications are on."
    }
    // Slack can end these a moment apart. Only say so when it's a real gap.
    const together = Math.abs(until - (app.status?.until ?? 0)) < 60
    if (together) return "Notifications are paused."
    const why = app.snoozeUntil ? "" : " by your Slack schedule"
    return `Notifications are paused${why} until ${clock(until, app.now)}.`
  })

  const hasLongWord = (name: string) => /\S{11}/.test(name)

  const canExtend = $derived(Boolean(app.status?.until || app.snoozeUntil))

  function press(event: PointerEvent, recipe: Recipe) {
    skipClick = false
    if (event.button !== 0) return
    start = { x: event.clientX, y: event.clientY }
    clearTimeout(timer)
    timer = setTimeout(() => hold(recipe), HOLD_MS)
  }

  function move(event: PointerEvent) {
    const far = Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10
    if (far) clearTimeout(timer)
  }

  function hold(recipe: Recipe) {
    clearTimeout(timer)
    skipClick = true
    if (!app.busy) held = recipe
  }

  function tap(recipe: Recipe) {
    clearTimeout(timer)
    if (skipClick) return void (skipClick = false)
    if (recipe.minutes < 1) held = recipe
    else void app.apply(recipe)
  }

  function closeSheet() {
    held = null
    skipClick = false
  }

  $effect(() => () => clearTimeout(timer))
</script>

<main data-mode={app.mode}>
  <header>
    <span class="brand">✌️ slackmngr</span>
    <button
      class="icon-button"
      aria-label="Recipes and settings"
      onclick={() => router.go("/settings")}
    >
      <Icon name="sliders" />
    </button>
  </header>

  <section aria-live="polite">
    {#if app.status?.emoji}
      <div class="emoji" aria-hidden="true">
        {emojiOrLetter(app.status.emoji)}
      </div>
    {/if}
    <h1 class={{ long: heading.length > 16, longer: heading.length > 40 }}>
      {heading}
    </h1>
    <p>
      {#if statusLine}{statusLine}<br />{/if}
      {dndLine}
    </p>
    {#if app.status || app.snoozeUntil}
      <div class="actions">
        <button class="clear" disabled={!!app.busy} onclick={app.clear}>
          Clear
        </button>
        {#if canExtend}
          <button disabled={!!app.busy} onclick={() => app.extend(15)}>
            +15 min
          </button>
        {/if}
        {#if app.snoozeUntil}
          <button disabled={!!app.busy} onclick={app.endDnd}>End DND</button>
        {/if}
      </div>
    {/if}
  </section>

  <div class="pad">
    {#each app.recipes as recipe (recipe.id)}
      <button
        class={[
          "key",
          { active: recipe.id === app.activeId, saving: recipe.id === app.busy },
        ]}
        aria-pressed={recipe.id === app.activeId}
        aria-disabled={!!app.busy}
        onpointerdown={(event) => press(event, recipe)}
        onpointermove={move}
        onpointerup={() => clearTimeout(timer)}
        onpointercancel={() => clearTimeout(timer)}
        oncontextmenu={(event) => {
          event.preventDefault()
          hold(recipe)
        }}
        onclick={() => tap(recipe)}
      >
        <span class="glyph" aria-hidden="true">
          {emojiOrLetter(recipe.emoji_name)}
        </span>
        <span class={["name", { tight: hasLongWord(recipe.name) }]}>
          {recipe.name}
        </span>
        <span class="time">
          {recipe.minutes ? span(recipe.minutes) : "Pick a time"}
          {#if recipe.dnd}
            <Icon name="moon" size={13} />
            <span class="sr">with DND</span>
          {/if}
        </span>
      </button>
    {/each}
    <p class="tip">Hold a recipe to pick a different time</p>
  </div>
</main>

{#if held}
  <TimeSheet recipe={held} onclose={closeSheet} />
{/if}

<style>
  main {
    height: 100vh;
    height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: calc(var(--top) + 4px) var(--side) 0;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    color: var(--fg);
  }
  header {
    flex: none;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-left: 8px;
  }
  .brand {
    font-size: 16px;
    font-weight: 700;
  }
  section {
    flex: 1 0 auto;
    padding: 12px 8px 20px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 12px;
  }
  .emoji {
    font-size: 52px;
    line-height: 1.1;
    font-weight: 800;
  }
  h1 {
    font-size: 50px;
    line-height: 1;
    letter-spacing: -0.03em;
    font-weight: 800;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  h1.long {
    font-size: 40px;
  }
  h1.longer {
    font-size: 28px;
  }
  section p {
    font-size: 19px;
    line-height: 1.35;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 6px;
  }
  .actions button {
    height: 48px;
    padding: 0 16px;
    border-radius: 24px;
    font-size: 17px;
    font-weight: 600;
    background: var(--key);
  }
  .actions .clear {
    padding: 0 20px;
    font-weight: 700;
    background: var(--fg);
    color: var(--bg);
  }
  .pad {
    position: relative;
    flex: 0 1 auto;
    min-height: 220px;
    padding-bottom: var(--bottom);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    border-radius: 20px 20px 0 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    grid-auto-rows: minmax(max-content, auto);
    gap: 10px;
  }
  .pad::-webkit-scrollbar {
    display: none;
  }
  .key {
    min-height: 116px;
    padding: 12px 6px 10px;
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    text-align: center;
    background: var(--key);
  }
  .key:focus-visible {
    outline-offset: -3px;
  }
  .key:active {
    transform: scale(0.96);
  }
  .key.active {
    background: var(--fg);
    color: var(--bg);
  }
  .key.saving {
    animation: pulse 0.7s ease-in-out infinite alternate;
  }
  @keyframes pulse {
    to {
      opacity: 0.45;
    }
  }
  .glyph {
    height: 40px;
    font-size: 34px;
    line-height: 40px;
    font-weight: 800;
  }
  .name {
    max-width: 100%;
    font-size: 16px;
    line-height: 1.1;
    font-weight: 700;
    text-wrap: balance;
    overflow-wrap: anywhere;
    hyphens: auto;
    -webkit-hyphens: auto;
  }
  .name.tight {
    font-size: 14px;
  }
  .time {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 13px;
    line-height: 1.1;
  }
  .tip {
    grid-column: 1 / -1;
    height: 56px;
    display: grid;
    place-items: center;
    font-size: 14px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  @media (max-height: 700px) {
    h1,
    h1.long {
      font-size: 34px;
    }
    h1.longer {
      font-size: 24px;
    }
    .emoji {
      font-size: 36px;
    }
    section {
      gap: 8px;
      padding: 4px 8px 14px;
    }
    .key {
      min-height: 104px;
    }
  }
  @media (min-width: 640px) and (orientation: landscape) {
    main {
      max-width: 960px;
      display: grid;
      grid-template: auto minmax(0, 1fr) / 1fr 1fr;
      column-gap: 24px;
    }
    header {
      grid-column: 1 / -1;
    }
    section {
      padding-bottom: calc(var(--bottom) + 56px);
      overflow-y: auto;
      justify-content: safe center;
    }
    .pad {
      align-self: center;
      max-height: 100%;
    }
  }
  @media (min-width: 640px) and (min-height: 600px) and (orientation: landscape) {
    h1 {
      font-size: 56px;
    }
    h1.long {
      font-size: 46px;
    }
    h1.longer {
      font-size: 34px;
    }
    .emoji {
      font-size: 60px;
    }
    section {
      gap: 14px;
    }
    .key {
      min-height: 132px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .key.saving {
      animation: none;
      opacity: 0.6;
    }
    .key:active {
      transform: none;
    }
  }
</style>
