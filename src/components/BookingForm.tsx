import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { formatDateLabel, formatSlotLabel } from '../lib/slots'
import type { FuelType, ImprovementGoal, Location, TransmissionType } from '../lib/types'

interface BookingFormProps {
  slotDate: string
  slotTime: string
  onBooked: () => void
  onSlotTaken: () => void
}

const UNIQUE_VIOLATION = '23505'
const FUEL_TYPES: { value: FuelType; label: string }[] = [
  { value: 'Petrol', label: 'Petrol' },
  { value: 'Diesel', label: 'Diesel' },
  { value: 'CNG', label: 'CNG' },
  { value: 'EV', label: 'EV (Electric)' },
  { value: 'Hybrid', label: 'Hybrid' },
]
const TRANSMISSION_TYPES: TransmissionType[] = ['Automatic', 'Manual']
const IMPROVEMENT_GOALS: ImprovementGoal[] = [
  'Better Performance',
  'Better Fuel Efficiency',
  'Both Performance & Efficiency',
]
const LOCATIONS: Location[] = [
  'VMAX AUTOTECH PRIVATE LIMITED\nMain G.T. Karnal Road, NH-1\nOpposite All India Radio Station\nDelhi - 110036',
]
const currentYear = new Date().getFullYear()

export function BookingForm({ slotDate, slotTime, onBooked, onSlotTaken }: BookingFormProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    customer_name: '',
    email: '',
    phone: '',
    vehicle_make: '',
    vehicle_model: '',
    vehicle_year: '',
    fuel_type: '' as FuelType | '',
    transmission_type: '' as TransmissionType | '',
    improvement_goal: '' as ImprovementGoal | '',
    location: LOCATIONS[0] as Location | '',
    notes: '',
  })

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const { error } = await supabase.from('bookings').insert({
      slot_date: slotDate,
      slot_time: slotTime,
      customer_name: form.customer_name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      vehicle_make: form.vehicle_make.trim(),
      vehicle_model: form.vehicle_model.trim(),
      vehicle_year: Number(form.vehicle_year),
      fuel_type: form.fuel_type,
      transmission_type: form.transmission_type,
      improvement_goal: form.improvement_goal,
      location: form.location,
      notes: form.notes.trim() || null,
    })

    setSubmitting(false)

    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        setError('Sorry, that slot was just booked by someone else. Please choose another slot.')
        onSlotTaken()
        return
      }
      setError(error.message)
      return
    }

    onBooked()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Slot Summary Card */}
      <div className="flex items-center gap-3 rounded-sm border border-brand-border bg-brand-surface-2 px-4 py-2.5">
        <div className="h-7 w-[3px] rounded-full bg-brand-primary flex-shrink-0" />
        <p className="text-lg text-brand-text-muted">
          <span className="font-semibold text-brand-text">{formatSlotLabel(slotTime)}</span>
          {' · '}
          <span className="font-semibold text-brand-text">{formatDateLabel(slotDate)}</span>
        </p>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Location" required>
          <select
            required
            value={form.location}
            onChange={(e) => update('location', e.target.value as Location)}
            className="input input-lg"
          >
            <option value="" disabled>
              Select a location
            </option>
            {LOCATIONS.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Full name" required>
          <input
            required
            value={form.customer_name}
            onChange={(e) => update('customer_name', e.target.value)}
            className="input input-lg"
          />
        </Field>
        <Field label="Email ID" required>
          <input
            required
            type="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            className="input input-lg"
          />
        </Field>
        <Field label="Phone number" required>
          <input
            required
            type="tel"
            value={form.phone}
            onChange={(e) => update('phone', e.target.value)}
            className="input input-lg"
          />
        </Field>
        <Field label="Brand" required>
          <input
            required
            placeholder="e.g. Mahindra"
            value={form.vehicle_make}
            onChange={(e) => update('vehicle_make', e.target.value)}
            className="input input-lg"
          />
        </Field>
        <Field label="Model" required>
          <input
            required
            placeholder="e.g. Thar Roxx"
            value={form.vehicle_model}
            onChange={(e) => update('vehicle_model', e.target.value)}
            className="input input-lg"
          />
        </Field>
        <Field label="Year" required>
          <input
            required
            type="number"
            inputMode="numeric"
            min={1980}
            max={currentYear + 1}
            placeholder={String(currentYear)}
            value={form.vehicle_year}
            onChange={(e) => update('vehicle_year', e.target.value)}
            className="input input-lg"
          />
        </Field>
        <Field label="Fuel type" required>
          <select
            required
            value={form.fuel_type}
            onChange={(e) => update('fuel_type', e.target.value as FuelType)}
            className="input input-lg"
          >
            <option value="" disabled>
              Select fuel type
            </option>
            {FUEL_TYPES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Transmission type" required>
          <select
            required
            value={form.transmission_type}
            onChange={(e) => update('transmission_type', e.target.value as TransmissionType)}
            className="input input-lg"
          >
            <option value="" disabled>
              Select transmission type
            </option>
            {TRANSMISSION_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="What would you like to improve in your vehicle?" required>
        <select
          required
          value={form.improvement_goal}
          onChange={(e) => update('improvement_goal', e.target.value as ImprovementGoal)}
          className="input input-lg"
        >
          <option value="" disabled>
            Select an option
          </option>
          {IMPROVEMENT_GOALS.map((goal) => (
            <option key={goal} value={goal}>
              {goal}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Notes (optional)">
        <textarea
          value={form.notes}
          onChange={(e) => update('notes', e.target.value)}
          rows={2}
          className="input input-lg"
        />
      </Field>

      {error && <p className="text-lg text-brand-danger">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-sm bg-brand-primary py-4 text-lg font-semibold text-white transition-all hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        style={{ boxShadow: submitting ? 'none' : '0 0 20px rgba(237,34,45,0.3)' }}
      >
        {submitting ? 'Booking…' : 'Confirm Booking →'}
      </button>
    </form>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="block text-lg">
      <span className="mb-1.5 block text-sm font-semibold uppercase tracking-wider text-brand-text-muted">
        {label}
        {required && <span className="text-brand-danger"> *</span>}
      </span>
      {children}
    </label>
  )
}
