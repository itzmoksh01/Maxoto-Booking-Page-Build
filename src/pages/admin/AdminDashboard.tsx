import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { generateDaySlots, formatSlotLabel, todayISODate } from '../../lib/slots'
import { DateStrip } from '../../components/DateStrip'
import type { BlockedSlot, Booking } from '../../lib/types'

const allSlots = generateDaySlots()

type BookingWithService = Booking & { services: { name: string } | null }

export function AdminDashboard() {
  const [selectedDate, setSelectedDate] = useState(todayISODate())
  const [bookings, setBookings] = useState<BookingWithService[]>([])
  const [blocked, setBlocked] = useState<BlockedSlot[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busySlot, setBusySlot] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const [bookingsRes, blockedRes] = await Promise.all([
      supabase
        .from('bookings')
        .select('*, services(name)')
        .eq('slot_date', selectedDate)
        .neq('status', 'cancelled')
        .order('slot_time'),
      supabase.from('blocked_slots').select('*').eq('slot_date', selectedDate),
    ])

    if (bookingsRes.error) setError(bookingsRes.error.message)
    else setBookings(bookingsRes.data as BookingWithService[])

    if (blockedRes.error) setError(blockedRes.error.message)
    else setBlocked(blockedRes.data)

    setLoading(false)
  }, [selectedDate])

  useEffect(() => {
    load()
  }, [load])

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  async function cancelBooking(id: string) {
    setBusySlot(id)
    const { error } = await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id)
    setBusySlot(null)
    if (error) setError(error.message)
    else load()
  }

  async function blockSlot(slotTime: string) {
    const reason = window.prompt('Reason for blocking this slot (optional):') ?? ''
    setBusySlot(slotTime)
    const { error } = await supabase
      .from('blocked_slots')
      .insert({ slot_date: selectedDate, slot_time: slotTime, reason: reason || null })
    setBusySlot(null)
    if (error) setError(error.message)
    else load()
  }

  async function unblockSlot(id: string) {
    setBusySlot(id)
    const { error } = await supabase.from('blocked_slots').delete().eq('id', id)
    setBusySlot(null)
    if (error) setError(error.message)
    else load()
  }

  const wholeDayBlock = blocked.find((b) => b.slot_time === null)

  async function toggleWholeDayBlock() {
    if (wholeDayBlock) {
      await unblockSlot(wholeDayBlock.id)
      return
    }
    const reason = window.prompt('Reason for closing this entire day (optional):') ?? ''
    setBusySlot('whole-day')
    const { error } = await supabase
      .from('blocked_slots')
      .insert({ slot_date: selectedDate, slot_time: null, reason: reason || null })
    setBusySlot(null)
    if (error) setError(error.message)
    else load()
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="heading-brand text-2xl text-brand-text">Admin dashboard</h1>
        <button
          type="button"
          onClick={handleLogout}
          className="text-sm text-brand-text-muted hover:text-brand-text"
        >
          Log out
        </button>
      </div>

      <DateStrip selectedDate={selectedDate} onSelect={setSelectedDate} />

      <div className="cut-corner mt-4 flex flex-wrap items-center justify-between gap-2 border border-brand-border bg-brand-surface p-3">
        <span className="text-sm text-brand-text">
          {wholeDayBlock ? `Day closed${wholeDayBlock.reason ? `: ${wholeDayBlock.reason}` : ''}` : 'Day is open'}
        </span>
        <button
          type="button"
          onClick={toggleWholeDayBlock}
          disabled={busySlot === 'whole-day'}
          className="cut-corner shrink-0 border border-brand-border px-3 py-1.5 text-xs font-medium text-brand-text hover:border-brand-primary disabled:opacity-60"
        >
          {wholeDayBlock ? 'Reopen day' : 'Close entire day'}
        </button>
      </div>

      {error && <p className="mt-3 text-sm text-brand-danger">{error}</p>}

      <div className="mt-6 space-y-3">
        {loading ? (
          <p className="text-sm text-brand-text-muted">Loading…</p>
        ) : (
          allSlots.map((slotTime) => {
            const booking = bookings.find((b) => b.slot_time === slotTime)
            const block = blocked.find((b) => b.slot_time === slotTime)
            const statusBorder = booking
              ? 'border-l-brand-primary'
              : block
                ? 'border-l-brand-text-muted'
                : 'border-l-brand-border'

            return (
              <div
                key={slotTime}
                className={`border border-l-4 border-brand-border bg-brand-surface p-4 ${statusBorder}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-brand-text">{formatSlotLabel(slotTime)}</span>

                  {!booking && !block && (
                    <button
                      type="button"
                      onClick={() => blockSlot(slotTime)}
                      disabled={busySlot === slotTime || !!wholeDayBlock}
                      className="cut-corner shrink-0 border border-brand-border px-3 py-1 text-xs font-medium text-brand-text hover:border-brand-primary disabled:opacity-60"
                    >
                      Block slot
                    </button>
                  )}
                  {block && (
                    <button
                      type="button"
                      onClick={() => unblockSlot(block.id)}
                      disabled={busySlot === block.id}
                      className="cut-corner shrink-0 border border-brand-border px-3 py-1 text-xs font-medium text-brand-text hover:border-brand-primary disabled:opacity-60"
                    >
                      Unblock
                    </button>
                  )}
                  {booking && (
                    <button
                      type="button"
                      onClick={() => cancelBooking(booking.id)}
                      disabled={busySlot === booking.id}
                      className="cut-corner shrink-0 border border-brand-danger px-3 py-1 text-xs font-medium text-brand-danger hover:bg-brand-danger hover:text-white disabled:opacity-60"
                    >
                      Cancel booking
                    </button>
                  )}
                </div>

                {booking && (
                  <div className="mt-2 grid gap-1 text-sm text-brand-text-muted sm:grid-cols-2">
                    <p>
                      <span className="text-brand-text">{booking.customer_name}</span> · {booking.phone}
                    </p>
                    {booking.email && <p>Email: {booking.email}</p>}
                    {booking.location && (
                      <p className="sm:col-span-2 whitespace-pre-line">Location: {booking.location}</p>
                    )}
                    {booking.services?.name && <p>Service: {booking.services.name}</p>}
                    {(booking.vehicle_make || booking.vehicle_model || booking.vehicle_year) && (
                      <p>
                        Vehicle:{' '}
                        {[booking.vehicle_make, booking.vehicle_model, booking.vehicle_year]
                          .filter(Boolean)
                          .join(' ')}
                        {booking.vehicle_reg ? ` (${booking.vehicle_reg})` : ''}
                      </p>
                    )}
                    {booking.fuel_type && <p>Fuel: {booking.fuel_type}</p>}
                    {booking.transmission_type && <p>Transmission: {booking.transmission_type}</p>}
                    {booking.improvement_goal && <p>Goal: {booking.improvement_goal}</p>}
                    {booking.preferred_contact_time && (
                      <p>Preferred contact time: {booking.preferred_contact_time}</p>
                    )}
                    {booking.notes && <p className="sm:col-span-2">Notes: {booking.notes}</p>}
                  </div>
                )}
                {block && (
                  <p className="mt-2 text-sm text-brand-text-muted">
                    Blocked{block.reason ? `: ${block.reason}` : ''}
                  </p>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
