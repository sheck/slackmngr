<script lang="ts">
  import { app } from "./app.svelte"
</script>

<div class="slot" role="status">
  {#if app.toast}
    <div class="toast">
      <span>{app.toast.message}</span>
      {#if app.toast.label}
        <button onclick={() => app.runToast()}>{app.toast.label}</button>
      {/if}
    </div>
  {:else if app.update}
    <div class="toast">
      <span>New version ready</span>
      <button onclick={app.update}>Reload</button>
    </div>
  {/if}
</div>

<style>
  .slot {
    position: fixed;
    z-index: 1;
    left: max(16px, 50vw - 224px);
    right: max(16px, 50vw - 224px);
    bottom: var(--bottom);
  }
  @media (min-width: 640px) and (orientation: landscape) {
    :global([data-mode]) ~ .slot {
      left: calc(max(0px, 50vw - 480px) + var(--side));
      right: calc(50vw + 12px);
    }
  }
  .toast {
    min-height: 56px;
    padding: 6px 6px 6px 20px;
    border: 1px solid #5a6070;
    border-radius: 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: #16181d;
    color: #fff;
    font-size: 16px;
    line-height: 1.2;
    font-weight: 600;
  }
  button {
    flex: none;
    height: 44px;
    padding: 0 16px;
    border-radius: 22px;
    background: #ffc93c;
    color: #16181d;
    font-weight: 700;
  }
</style>
