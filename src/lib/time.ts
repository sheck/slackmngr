export function span(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours >= 48) {
    const days = Math.floor(hours / 24)
    return hours % 24 ? `${days} days ${hours % 24} hr` : `${days} days`
  }
  return rest ? `${hours} hr ${rest} min` : `${hours} hr`
}

export const minutesUntil = (epoch: number, now: number) =>
  Math.max(0, Math.ceil((epoch * 1000 - now) / 60_000))

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

export function clock(epoch: number, now: number): string {
  const date = new Date(epoch * 1000)
  const time = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  })
  const today = new Date(now)
  if (sameDay(date, today)) return time
  const tomorrow = new Date(now)
  tomorrow.setDate(today.getDate() + 1)
  if (sameDay(date, tomorrow)) return `${time} tomorrow`
  const day = date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
  return `${day}, ${time}`
}

export type TimeChoice = { label: string; detail: string; minutes: number }

export function timeChoices(now: number): TimeChoice[] {
  const until = (minutes: number) => ({
    minutes,
    label: span(minutes),
    detail: `until ${clock(now / 1000 + minutes * 60, now)}`,
  })
  const at = (hour: number, dayOffset: number) => {
    const date = new Date(now)
    date.setDate(date.getDate() + dayOffset)
    date.setHours(hour, 0, 0, 0)
    return minutesUntil(date.getTime() / 1000, now)
  }
  const named = (hour: number, minutes: number) => {
    const date = new Date(now)
    date.setHours(hour, 0, 0, 0)
    const time = date.toLocaleTimeString([], { hour: "numeric" })
    return { minutes, label: `Until ${time}`, detail: span(minutes) }
  }
  const toFive = at(17, 0)
  const toEight = at(8, 0)
  return [
    until(15),
    until(30),
    until(60),
    until(120),
    toFive >= 15 ? named(17, toFive) : until(240),
    named(8, toEight >= 15 ? toEight : at(8, 1)),
  ]
}
