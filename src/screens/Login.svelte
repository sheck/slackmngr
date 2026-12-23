<script lang="ts">
  import { app } from "../lib/app.svelte"
  import { router } from "../lib/router.svelte"
  import { describeError, SlackError } from "../lib/slack"

  const SCOPES = "dnd:read,dnd:write,users.profile:read,users.profile:write"

  const installed =
    matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true
  const isApple = /iPhone|iPad/.test(navigator.userAgent)

  let token = $state("")
  let problem = $state("")
  let connecting = $state(false)

  async function connect(event: SubmitEvent) {
    event.preventDefault()
    connecting = true
    problem = ""
    try {
      await app.signIn(token)
      router.replace("/")
    } catch (error) {
      problem =
        error instanceof SlackError && error.code === "missing_scope"
          ? "That token is missing one of the four scopes above."
          : `${describeError(error)}. Nothing was saved.`
    } finally {
      connecting = false
    }
  }

  async function copyScopes() {
    try {
      await navigator.clipboard.writeText(SCOPES)
      app.say("Scopes copied")
    } catch {
      app.say("Couldn't copy the scopes")
    }
  }
</script>

<main>
  <div class="peace" aria-hidden="true">✌️</div>
  <h1>Step away in one tap</h1>

  <form onsubmit={connect}>
    <ol>
      {#if !installed}
        <li>
          <h2>Add this to your home screen</h2>
          <p>
            {isApple
              ? "Tap Share, then Add to Home Screen, and open it from there."
              : "Use your browser's install option, and open it from there."}
            The installed app may not see a token you paste here.
          </p>
        </li>
      {/if}
      <li>
        <h2>Have your Slack token ready</h2>
        <p>
          It needs four scopes: dnd:read, dnd:write, users.profile:read and
          users.profile:write.
        </p>
        <button type="button" class="copy" onclick={copyScopes}>
          Copy scopes
        </button>
      </li>
      <li>
        <h2><label for="token">Paste the token</label></h2>
        <input
          id="token"
          class="input"
          bind:value={token}
          required
          placeholder="xoxp-"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          aria-describedby="token-note"
        />
        <p id="token-note" role="status" class={{ problem }}>
          {problem || "It stays on this device."}
        </p>
      </li>
    </ol>
    <button class="connect" disabled={connecting}>
      {connecting ? "Connecting" : "Connect to Slack"}
    </button>
  </form>
  <a href="#/settings">About slackmngr</a>
</main>

<style>
  main {
    min-height: 100vh;
    min-height: 100dvh;
    max-width: 480px;
    margin: 0 auto;
    padding: calc(var(--top) + 20px) 24px var(--bottom);
    display: flex;
    flex-direction: column;
    gap: 22px;
    background: #ffc93c;
    color: #16181d;
    color-scheme: light;
  }
  .peace {
    font-size: 56px;
    line-height: 1.1;
  }
  h1 {
    font-size: 46px;
    line-height: 0.98;
    letter-spacing: -0.035em;
    font-weight: 800;
  }
  form {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 28px;
  }
  ol {
    display: flex;
    flex-direction: column;
    gap: 22px;
    counter-reset: step;
  }
  li {
    position: relative;
    padding: 5px 0 0 48px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
    counter-increment: step;
  }
  li::before {
    content: counter(step);
    position: absolute;
    left: 0;
    top: 0;
    width: 34px;
    height: 34px;
    border-radius: 17px;
    display: grid;
    place-items: center;
    background: #16181d;
    color: #ffc93c;
    font-size: 17px;
    font-weight: 800;
  }
  h2 {
    font-size: 19px;
    line-height: 1.2;
    font-weight: 700;
  }
  p {
    font-size: 16px;
    line-height: 1.4;
  }
  .copy {
    height: 44px;
    margin-top: 6px;
    padding: 0 18px;
    border-radius: 22px;
    background: #ffe08f;
    font-size: 16px;
    font-weight: 700;
  }
  .input {
    margin-top: 6px;
    background: #fff;
    border-color: #16181d;
  }
  .problem {
    font-weight: 800;
  }
  .connect {
    width: 100%;
    min-height: 58px;
    border-radius: 29px;
    background: #16181d;
    color: #fff;
    font-size: 19px;
    font-weight: 700;
  }
  a {
    align-self: center;
    padding: 12px;
    font-size: 16px;
    font-weight: 600;
  }
</style>
