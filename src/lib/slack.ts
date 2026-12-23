export class SlackError extends Error {
  constructor(public code: string) {
    super(code)
  }
}

const TOKEN_ERRORS = [
  "invalid_auth",
  "not_authed",
  "account_inactive",
  "token_revoked",
  "token_expired",
  "no_permission",
  "missing_scope",
  "not_allowed_token_type",
]

export const isTokenError = (error: unknown) =>
  error instanceof SlackError && TOKEN_ERRORS.includes(error.code)

export function describeError(error: unknown): string {
  const code = error instanceof SlackError ? error.code : ""
  switch (code) {
    case "offline":
      return "Slack didn't respond"
    case "missing_scope":
      return "Your token is missing a scope"
    case "ratelimited":
      return "Slack is busy. Wait a minute"
    case "too_long":
      return "That's too long for Slack DND"
  }
  if (isTokenError(error)) return "Slack didn't accept your token"
  return code ? `Slack said: ${code}` : "Something went wrong"
}

type Profile = {
  status_text: string
  status_emoji: string
  status_expiration?: number
}
type Dnd = {
  snooze_enabled?: boolean
  snooze_endtime?: number
  dnd_enabled?: boolean
  next_dnd_start_ts?: number
  next_dnd_end_ts?: number
}

// Slack's API doesn't allow the Authorization header from a browser, so the
// token has to go in a form body, and so every call is a POST.
async function call<T>(token: string, method: string, params = {}): Promise<T> {
  let json
  try {
    const response = await fetch(`https://slack.com/api/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...params, token }),
      signal: timeout(15_000),
    })
    if (response.status === 429) throw new SlackError("ratelimited")
    json = await response.json()
  } catch (error) {
    throw error instanceof SlackError ? error : new SlackError("offline")
  }
  if (!json.ok) throw new SlackError(json.error ?? "unknown_error")
  return json
}

function timeout(ms: number) {
  const controller = new AbortController()
  setTimeout(() => controller.abort(), ms)
  return controller.signal
}

export type SlackStatus = {
  text: string
  emoji: string
  /** Epoch seconds. 0 means it stays until it's cleared. */
  until: number
}
export type SlackDnd = {
  /** Epoch seconds, or 0 when not snoozed. */
  snoozeUntil: number
  /** The regular DND hours set in Slack's own preferences. */
  schedule: { start: number; end: number } | null
}

const unescape = (text: string) =>
  text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")

const toStatus = (profile: Profile): SlackStatus => ({
  text: unescape(profile.status_text ?? ""),
  emoji: profile.status_emoji ?? "",
  until: profile.status_expiration ?? 0,
})

function toDnd(dnd: Dnd): SlackDnd {
  const snoozeUntil = dnd.snooze_enabled ? (dnd.snooze_endtime ?? 0) : 0
  const { next_dnd_start_ts: start, next_dnd_end_ts: end } = dnd
  // During a snooze, Slack can give the snooze itself as the current DND hours.
  const isSnooze = snoozeUntil > 0 && start! * 1000 <= Date.now()
  const known = dnd.dnd_enabled && start && end && !isSnooze
  return { snoozeUntil, schedule: known ? { start, end } : null }
}

export const slack = {
  async getStatus(token: string) {
    const { profile } = await call<{ profile: Profile }>(
      token,
      "users.profile.get"
    )
    return toStatus(profile)
  },

  async setStatus(token: string, { text, emoji, until }: SlackStatus) {
    const { profile } = await call<{ profile: Profile }>(
      token,
      "users.profile.set",
      {
        profile: JSON.stringify({
          status_text: text,
          status_emoji: emoji,
          status_expiration: until,
        }),
      }
    )
    return toStatus(profile)
  },

  async getDnd(token: string) {
    return toDnd(await call<Dnd>(token, "dnd.info"))
  },

  async snooze(token: string, minutes: number) {
    const dnd = await call<{ snooze_endtime: number }>(token, "dnd.setSnooze", {
      num_minutes: String(minutes),
    })
    return dnd.snooze_endtime
  },

  /**
   * Slack returns an error when there's no snooze to end, and the docs don't
   * say which one, so on an error this checks if a snooze is still running.
   */
  async endSnooze(token: string) {
    try {
      return toDnd(await call<Dnd>(token, "dnd.endSnooze"))
    } catch (error) {
      const dnd = await slack.getDnd(token)
      if (dnd.snoozeUntil) throw error
      return dnd
    }
  },
}
