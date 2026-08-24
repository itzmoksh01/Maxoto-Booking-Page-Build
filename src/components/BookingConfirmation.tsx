import { formatDateLabel, formatSlotLabel } from '../lib/slots'

interface BookingConfirmationProps {
  date: string
  time: string
  onBookAnother: () => void
}

export function BookingConfirmation({ date, time, onBookAnother }: BookingConfirmationProps) {
  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center px-4">
      <div className="w-full max-w-xl text-center">
        {/* Glow circle */}
        <div className="relative mx-auto mb-10 flex h-28 w-28 items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-brand-success/20 animate-ping" style={{ animationDuration: '2s' }} />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-brand-success/10 border border-brand-success/30">
            <svg viewBox="0 0 24 24" fill="none" className="h-12 w-12" stroke="currentColor" strokeWidth={2.5} style={{ color: '#10b981' }}>
              <path d="M4 12.5L9.5 18L20 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <p className="text-lg font-semibold uppercase tracking-[0.2em] text-brand-primary mb-4">Booking Confirmed</p>
        <h1 className="heading-brand text-5xl text-brand-text mb-6">You're all set.</h1>

        <div className="mx-auto mb-8 rounded-sm border border-brand-border bg-brand-surface p-7"
          style={{ boxShadow: '0 0 0 1px rgba(237,34,45,0.08), 0 20px 40px rgba(0,0,0,0.5)' }}>
          <div className="h-[2px] bg-gradient-to-r from-transparent via-brand-primary to-transparent -mt-7 mx-0 mb-7 -mx-7" />
          <p className="text-xl text-brand-text-muted leading-relaxed">
            Your slot on{' '}
            <span className="font-semibold text-brand-text">{formatDateLabel(date)}</span>{' '}
            at{' '}
            <span className="font-semibold text-brand-text">{formatSlotLabel(time)}</span>{' '}
            is reserved. We'll contact you if anything changes.
          </p>
        </div>

        <button
          type="button"
          onClick={onBookAnother}
          className="rounded-sm border border-brand-border bg-brand-surface-2 px-8 py-4 text-lg font-semibold text-brand-text transition-all hover:border-brand-primary/50 hover:text-brand-primary"
        >
          Book another slot
        </button>
      </div>
    </div>
  )
}
