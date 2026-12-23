// Regenerates src/lib/emoji-data.json from emoji-datasource, the set whose
// short names Slack uses. Each entry is [character, name, ...aliases], in
// picker order.
import { createRequire } from "node:module"
import { writeFileSync } from "node:fs"

const emoji = createRequire(import.meta.url)("emoji-datasource/emoji.json")
const toChar = (unified) =>
  String.fromCodePoint(...unified.split("-").map((code) => parseInt(code, 16)))

const entries = emoji
  .filter((e) => e.category !== "Component")
  .sort((a, b) => a.sort_order - b.sort_order)
  .map((e) => [toChar(e.unified), ...new Set([e.short_name, ...e.short_names])])

writeFileSync(
  new URL("../src/lib/emoji-data.json", import.meta.url),
  JSON.stringify(entries)
)
console.log(`${entries.length} emoji`)
