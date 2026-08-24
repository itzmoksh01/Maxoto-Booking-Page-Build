// Bookable 1-hour slots, on the hour, with a 1-hour gap between each:
// 9–10, 11–12, 1–2, 3–4, 5–6.
export const SLOT_START_HOURS = [9, 11, 13, 15, 17]

// How many days ahead the date picker shows — kept in one place so the
// booking page can prefetch availability for exactly this window in a
// single query instead of refetching on every date click.
export const BOOKING_WINDOW_DAYS = 14

export function dateRangeISO(daysAhead: number = BOOKING_WINDOW_DAYS): string[] {
  return Array.from({ length: daysAhead }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
}

export function generateDaySlots(): string[] {
  return SLOT_START_HOURS.map((hour) => `${String(hour).padStart(2, '0')}:00:00`)
}

export function formatSlotLabel(slotTime: string): string {
  const [hourStr] = slotTime.split(':')
  const hour = Number(hourStr)
  const end = hour + 1
  const fmt = (h: number) => {
    const period = h >= 12 ? 'PM' : 'AM'
    const displayHour = h % 12 === 0 ? 12 : h % 12
    return `${displayHour}:00 ${period}`
  }
  return `${fmt(hour)} – ${fmt(end)}`
}

export function formatDateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

export function todayISODate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// We're closed Sundays, so the customer-facing date strip hides them. If
// today is a Sunday, default the initial selection to Monday instead of a
// date that has no corresponding button to appear "selected".
export function firstBookableISODate(): string {
  const d = new Date()
  if (d.getDay() === 0) d.setDate(d.getDate() + 1)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isPastSlot(dateISO: string, slotTime: string): boolean {
  const [h, m] = slotTime.split(':').map(Number)
  const slotDateTime = new Date(`${dateISO}T00:00:00`)
  slotDateTime.setHours(h, m, 0, 0)
  return slotDateTime.getTime() < Date.now()
}
