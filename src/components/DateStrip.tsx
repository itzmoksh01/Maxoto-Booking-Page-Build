import { BOOKING_WINDOW_DAYS } from '../lib/slots'

interface DateStripProps {
  selectedDate: string
  onSelect: (dateISO: string) => void
  daysAhead?: number
  size?: 'normal' | 'large'
  excludeSunday?: boolean
}

const SUNDAY = 0

function toISO(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function DateStrip({
  selectedDate,
  onSelect,
  daysAhead = BOOKING_WINDOW_DAYS,
  size = 'normal',
  excludeSunday = false,
}: DateStripProps) {
  const days = Array.from({ length: daysAhead }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return d
  }).filter((d) => !excludeSunday || d.getDay() !== SUNDAY)

  const isLarge = size === 'large'

  return (
    <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
      {days.map((d) => {
        const iso = toISO(d)
        const isSelected = iso === selectedDate
        return (
          <button
            key={iso}
            type="button"
            onClick={() => onSelect(iso)}
            className={`flex flex-col items-center rounded-sm border transition-all duration-200 ${
              isLarge ? 'min-w-[78px] px-3 py-4 text-lg' : 'min-w-[60px] px-3 py-3 text-sm'
            } ${
              isSelected
                ? 'border-brand-primary bg-brand-primary/10 text-brand-text shadow-[0_0_0_1px_var(--brand-primary)]'
                : 'border-brand-border bg-brand-surface-2 text-brand-text-muted hover:border-brand-primary/50 hover:text-brand-text'
            }`}
          >
            <span className={`uppercase tracking-widest mb-1 opacity-70 ${isLarge ? 'text-sm' : 'text-[10px]'}`}>
              {d.toLocaleDateString(undefined, { weekday: 'short' })}
            </span>
            <span
              className={`font-bold leading-none ${isLarge ? 'text-2xl' : 'text-lg'} ${isSelected ? 'text-brand-primary' : ''}`}
            >
              {d.getDate()}
            </span>
            <span className={`uppercase tracking-widest mt-1 opacity-70 ${isLarge ? 'text-sm' : 'text-[10px]'}`}>
              {d.toLocaleDateString(undefined, { month: 'short' })}
            </span>
          </button>
        )
      })}
    </div>
  )
}
