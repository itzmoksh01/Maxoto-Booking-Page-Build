import { formatSlotLabel } from '../lib/slots'

interface SlotGridProps {
  slots: string[]
  takenSlots: Set<string>
  selected: string | null
  onSelect: (slotTime: string) => void
}

export function SlotGrid({ slots, takenSlots, selected, onSelect }: SlotGridProps) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {slots.map((slot) => {
        const isSelected = selected === slot
        const isOccupied = takenSlots.has(slot)
        return (
          <button
            key={slot}
            type="button"
            disabled={isOccupied}
            onClick={() => onSelect(slot)}
            className={`group flex flex-col items-center justify-center gap-1.5 rounded-sm border px-3 py-5 transition-all duration-200 ${
              isOccupied
                ? 'cursor-not-allowed border-brand-border bg-brand-surface-2/50 text-brand-text-muted opacity-60'
                : isSelected
                  ? 'border-brand-accent bg-brand-accent/10 text-brand-text shadow-[0_0_0_1px_var(--brand-accent),0_0_20px_rgba(237,34,45,0.15)]'
                  : 'border-brand-border bg-brand-surface-2 text-brand-text hover:border-brand-accent/50 hover:bg-brand-surface'
            }`}
          >
            <span className={`text-lg font-semibold ${isSelected && !isOccupied ? 'text-brand-primary' : ''}`}>
              {formatSlotLabel(slot)}
            </span>
            <span
              className={`text-sm font-normal uppercase tracking-[0.15em] ${
                isSelected && !isOccupied ? 'text-brand-primary/70' : 'text-brand-text-muted'
              }`}
            >
              {isOccupied ? 'Booked' : isSelected ? '✓ Selected' : 'Available'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
