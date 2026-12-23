<script lang="ts">
  import { onMount } from "svelte"
  import { searchEmoji } from "../lib/emoji"

  let {
    onpick,
    onclose,
  }: { onpick: (code: string) => void; onclose: () => void } = $props()

  let dialog: HTMLDialogElement
  let query = $state("")
  const results = $derived(searchEmoji(query, 120))

  onMount(() => dialog.showModal())
</script>

<dialog bind:this={dialog} aria-label="Choose an emoji" {onclose}>
  <div class="top">
    <input
      class="input"
      type="search"
      aria-label="Search emoji"
      placeholder="Search emoji"
      autocomplete="off"
      bind:value={query}
    />
    <button class="pill soft" onclick={() => dialog.close()}>Cancel</button>
  </div>
  <div class="grid">
    {#each results as { char, code } (code)}
      <button
        aria-label={code.replace(/[:_]/g, " ").trim()}
        onclick={() => {
          onpick(code)
          dialog.close()
        }}
      >
        {char}
      </button>
    {:else}
      <p class="hint">
        Nothing matches. For your workspace's own emoji, type its code instead.
      </p>
    {/each}
  </div>
</dialog>

<style>
  .top {
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .grid {
    height: 46dvh;
    margin-top: 14px;
    overflow-y: auto;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(48px, 1fr));
    align-content: start;
  }
  .grid button {
    height: 48px;
    font-size: 28px;
  }
  .grid button:focus-visible {
    outline-offset: -3px;
  }
  .hint {
    grid-column: 1 / -1;
    padding: 12px 0;
  }
</style>
