import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BOOKING_WINDOW_DAYS, dateRangeISO, firstBookableISODate, generateDaySlots, isPastSlot } from '../lib/slots'
import { DateStrip } from '../components/DateStrip'
import { SlotGrid } from '../components/SlotGrid'
import { BookingForm } from '../components/BookingForm'
import { BookingConfirmation } from '../components/BookingConfirmation'

const allSlots = generateDaySlots()

interface DayAvailability {
  taken: Set<string>
  blockedReason: string | null
}

export function BookingPage() {
  const [selectedDate, setSelectedDate] = useState(firstBookableISODate())
  const [availabilityMap, setAvailabilityMap] = useState<Map<string, DayAvailability>>(new Map())
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirmedBooking, setConfirmedBooking] = useState<{ date: string; time: string } | null>(null)

  // Fetch availability for the whole visible date window in one query so
  // clicking between dates is instant (no per-click round trip).
  const loadAvailability = useCallback(async () => {
    const dates = dateRangeISO(BOOKING_WINDOW_DAYS)
    const { data, error } = await supabase
      .from('slot_availability')
      .select('slot_date, slot_time, reason')
      .gte('slot_date', dates[0])
      .lte('slot_date', dates[dates.length - 1])

    if (error) {
      setError(error.message)
      return
    }

    const map = new Map<string, DayAvailability>()
    for (const date of dates) map.set(date, { taken: new Set(), blockedReason: null })
    for (const row of data ?? []) {
      const entry = map.get(row.slot_date)
      if (!entry) continue
      if (row.slot_time === null) entry.blockedReason = row.reason ?? 'Closed'
      else entry.taken.add(row.slot_time)
    }
    setAvailabilityMap(map)
  }, [])

  useEffect(() => {
    setLoading(true)
    loadAvailability().finally(() => setLoading(false))
  }, [loadAvailability])

  const dayAvailability = availabilityMap.get(selectedDate)
  const dayBlocked = dayAvailability?.blockedReason ?? null

  // Past-time slots are hidden entirely, but booked slots stay visible as a
  // disabled "Occupied" card rather than disappearing, so customers can see
  // the full picture of the day.
  const visibleSlots = useMemo(() => {
    return allSlots.filter((s) => !isPastSlot(selectedDate, s))
  }, [selectedDate])
  const takenSlots = dayAvailability?.taken ?? new Set<string>()

  if (confirmedBooking) {
    return (
      <BookingConfirmation
        date={confirmedBooking.date}
        time={confirmedBooking.time}
        onBookAnother={() => setConfirmedBooking(null)}
      />
    )
  }

  return (
    <div className="min-h-screen bg-brand-bg">
      {/* Page Header */}
      <div className="mx-auto max-w-4xl px-4 pt-6 pb-2 text-center">
        <p className="text-lg font-semibold uppercase tracking-[0.2em] text-brand-primary mb-2">Maxoto Performance Labs</p>
        <h1 className="font-brand-heading uppercase tracking-wide text-5xl font-extrabold text-brand-text sm:text-6xl md:text-7xl leading-none">
          Book your <span className="text-brand-primary">enhancement</span> slot
        </h1>
        <div className="mx-auto mt-4 flex items-center gap-3 justify-center">
          <div className="h-px flex-1 bg-brand-border max-w-[80px]" />
          <div className="h-1.5 w-1.5 rotate-45 bg-brand-primary" />
          <div className="h-px flex-1 bg-brand-border max-w-[80px]" />
        </div>
        <p className="mt-3 text-xl text-brand-text-muted">
          Schedule a professional 1-hour slot (9 AM – 6 PM) for your custom vehicle upgrade.
        </p>
      </div>

      {/* Booking Panel */}
      <div className="mx-auto max-w-4xl px-4 py-6">
        <div className="overflow-hidden rounded-sm border border-brand-border bg-brand-surface shadow-2xl"
          style={{ boxShadow: '0 0 0 1px rgba(237,34,45,0.08), 0 25px 50px rgba(0,0,0,0.6)' }}>

          {/* Red accent top bar */}
          <div className="h-[3px] bg-gradient-to-r from-transparent via-brand-primary to-transparent" />

          <div className="p-5 sm:p-6 lg:p-7">
            {/* Step 1 */}
            <div className="mb-5">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-brand-primary text-lg font-bold text-white">1</span>
                <h2 className="heading-brand text-xl tracking-[0.1em] text-brand-text-muted">Select a Date</h2>
              </div>
              <DateStrip selectedDate={selectedDate} onSelect={setSelectedDate} size="large" excludeSunday />
            </div>

            {/* Divider */}
            <div className="mb-5 h-px bg-brand-border" />

            {/* Step 2 */}
            <div className="mb-5">
              <div className="flex items-center gap-2.5 mb-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-brand-primary text-lg font-bold text-white">2</span>
                <h2 className="heading-brand text-xl tracking-[0.1em] text-brand-text-muted">Select a Time Slot</h2>
              </div>
              {loading ? (
                <SlotGridSkeleton />
              ) : dayBlocked ? (
                <p className="rounded-sm border border-brand-border bg-brand-surface-2 p-4 text-lg text-brand-text-muted">
                  We're closed on this day ({dayBlocked}). Please pick another date.
                </p>
              ) : visibleSlots.length === 0 ? (
                <p className="rounded-sm border border-brand-border bg-brand-surface-2 p-4 text-lg text-brand-text-muted">
                  All slots for this day have passed. Please pick another date.
                </p>
              ) : (
                <SlotGrid
                  slots={visibleSlots}
                  takenSlots={takenSlots}
                  selected={selectedSlot}
                  onSelect={setSelectedSlot}
                />
              )}
              {error && <p className="mt-3 text-base text-brand-danger">{error}</p>}
            </div>

            {/* Step 3 — only when slot selected */}
            {selectedSlot && !dayBlocked && (
              <>
                <div className="mb-5 h-px bg-brand-border" />
                <div>
                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-brand-primary text-lg font-bold text-white">3</span>
                    <h2 className="heading-brand text-xl tracking-[0.1em] text-brand-text-muted">Your Details</h2>
                  </div>
                  <BookingForm
                    slotDate={selectedDate}
                    slotTime={selectedSlot}
                    onBooked={async () => {
                      setConfirmedBooking({ date: selectedDate, time: selectedSlot })
                      setSelectedSlot(null)
                      await loadAvailability()
                    }}
                    onSlotTaken={async () => {
                      setSelectedSlot(null)
                      await loadAvailability()
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function SlotGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="cut-corner h-14 animate-pulse border border-brand-border bg-brand-surface-2" />
      ))}
    </div>
  )
}
