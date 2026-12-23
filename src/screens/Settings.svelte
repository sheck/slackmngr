<script lang="ts">
  import { app } from "../lib/app.svelte"
  import Icon from "../lib/Icon.svelte"
  import { router } from "../lib/router.svelte"

  const REPO = "https://github.com/sheck/slackmngr"
  let visible = $state(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(app.token)
      app.say("Token copied")
    } catch {
      app.say("Couldn't copy the token")
    }
  }

  async function remove() {
    if (!confirm("Remove your Slack token? You'll need it to sign in again."))
      return
    await app.signOut()
    router.replace("/")
  }
</script>

<main class="screen">
  <header>
    <button
      class="icon-button back"
      aria-label="Back"
      onclick={() => router.go("/")}
    >
      <Icon name="back" />
    </button>
    <h1 class="title">Settings</h1>
  </header>

  <a class="card row" href="#/edit">
    <span>
      Recipes
      <small>
        {app.recipes.length === 1 ? "1 recipe" : `${app.recipes.length} recipes`}.
        Reorder, edit, import, export.
      </small>
    </span>
    <Icon name="next" size={20} />
  </a>

  {#if app.token}
    <section class="card token">
      <h2>Slack token</h2>
      <p>Saved only on this device. It is sent to Slack and nowhere else.</p>
      <code>{visible ? app.token : `${app.token.slice(0, 5)}••••••••••••`}</code>
      <div class="pair">
        <button class="pill soft" onclick={() => (visible = !visible)}>
          {visible ? "Hide" : "Show"}
        </button>
        <button class="pill soft" onclick={copy}>Copy</button>
      </div>
      <button class="danger" onclick={remove}>
        Remove token from this device
      </button>
    </section>
  {/if}

  <div class="card">
    <a
      class="row"
      href="{REPO}/blob/main/CHANGELOG.md#changelog"
      target="_blank"
      rel="noreferrer"
    >
      <span>What's new <small>Version {__APP_VERSION__}</small></span>
      <Icon name="next" size={20} />
    </a>
    <a class="row line" href={REPO} target="_blank" rel="noreferrer">
      <span>Source on GitHub</span>
      <Icon name="next" size={20} />
    </a>
  </div>
</main>

<style>
  .back {
    margin-left: -12px;
  }
  .row {
    min-height: 60px;
    padding: 10px 14px 10px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 17px;
    font-weight: 700;
    text-decoration: none;
  }
  .row:focus-visible {
    outline-offset: -3px;
  }
  .line {
    border-top: 1px solid var(--line);
  }
  small {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    font-weight: 500;
    color: var(--muted);
  }
  .token {
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  h2 {
    margin-bottom: -10px;
    font-size: 17px;
    font-weight: 700;
  }
  p {
    font-size: 15px;
    line-height: 1.35;
    color: var(--muted);
  }
  code {
    padding: 14px 16px;
    border-radius: 14px;
    background: var(--ground);
    font-size: 15px;
    overflow-wrap: anywhere;
    user-select: all;
    -webkit-user-select: all;
  }
</style>
