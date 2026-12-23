import data from "./emoji-data.json"

const entries = data as string[][]
const byName = new Map<string, string>()
const byChar = new Map<string, string>()
const bare = (char: string) => char.replace(/\uFE0F/g, "")

for (const [char, ...names] of entries) {
  for (const name of names) byName.set(name, char)
  byChar.set(bare(char), names[0])
}

const SKIN_TONES: Record<string, string> = {
  "2": "🏻",
  "3": "🏼",
  "4": "🏽",
  "5": "🏾",
  "6": "🏿",
}

const SKIN_TONE = /\p{Emoji_Modifier}/u
const isEmoji = (text: string) => /^\p{Extended_Pictographic}/u.test(text)

export function emojiFor(code: string): string | null {
  const trimmed = code.trim()
  if (isEmoji(trimmed) || byChar.has(bare(trimmed))) return trimmed
  const match = trimmed.match(/^:?([^:\s]+?):?(?::skin-tone-([2-6]):?)?$/)
  const char = match && byName.get(match[1])
  if (!char) return null
  return match[2] ? bare(char) + SKIN_TONES[match[2]] : char
}

export function emojiOrLetter(code: string): string {
  return (
    emojiFor(code) ??
    code
      .replace(/[^\p{L}\p{N}]/gu, "")
      .charAt(0)
      .toUpperCase()
  )
}

export function toCode(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ""
  const name = byChar.get(bare(trimmed))
  if (name) return `:${name}:`
  const tone = trimmed.match(SKIN_TONE)?.[0]
  const toned = tone && byChar.get(bare(trimmed.replace(tone, "")))
  if (toned) {
    const number = Object.keys(SKIN_TONES).find((n) => SKIN_TONES[n] === tone)
    return `:${toned}::skin-tone-${number}:`
  }
  if (isEmoji(trimmed)) return trimmed
  return `:${trimmed.replace(/^:+|:+$/g, "")}:`
}

/** Status text can hold codes too: "Back at 3 :wave:". */
export function replaceCodes(text: string): string {
  return text.replace(
    /:[^:\s]+:(?::skin-tone-[2-6]:)?/g,
    (code) => emojiFor(code) ?? code
  )
}

export function searchEmoji(query: string, limit = 60) {
  const words = query
    .toLowerCase()
    .split(/[\s:_]+/)
    .filter(Boolean)
  const found: { char: string; code: string }[] = []
  for (const [char, ...names] of entries) {
    if (words.every((word) => names.some((name) => name.includes(word)))) {
      found.push({ char, code: `:${names[0]}:` })
      if (found.length === limit) break
    }
  }
  return found
}
