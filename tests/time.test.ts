import { expect, test } from "vitest"
import { clock, minutesUntil, span, timeChoices } from "../src/lib/time"

const at = (hour: number, minute = 0) =>
  new Date(2026, 11, 23, hour, minute).getTime()

test("spans read naturally", () => {
  expect([15, 60, 90, 720, 2880, 3000].map(span)).toEqual([
    "15 min",
    "1 hr",
    "1 hr 30 min",
    "12 hr",
    "2 days",
    "2 days 2 hr",
  ])
})

test("time left rounds up and never goes negative", () => {
  const now = at(12)
  expect(minutesUntil(now / 1000 + 61, now)).toBe(2)
  expect(minutesUntil(now / 1000 - 61, now)).toBe(0)
})

test("times on another day say so", () => {
  const now = at(12)
  expect(clock(at(13, 20) / 1000, now)).toMatch(/^1:20\sPM$/)
  expect(clock(now / 1000 + 86400, now)).toMatch(/tomorrow$/)
  expect(clock(now / 1000 + 5 * 86400, now)).toMatch(/Dec 28/)
})

test("held choices always lead to a time in the future", () => {
  const find = (hour: number, minute = 0) =>
    timeChoices(at(hour, minute)).map((c) => c.minutes)
  expect(find(12, 20)).toEqual([15, 30, 60, 120, 280, 1240])
  expect(find(18)).toEqual([15, 30, 60, 120, 240, 900])
  expect(find(7)).toEqual([15, 30, 60, 120, 600, 120])
})
