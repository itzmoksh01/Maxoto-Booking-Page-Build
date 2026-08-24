import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type Status = 'checking' | 'cancelled' | 'not-found' | 'error'

export function CancelBooking() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState<Status>('checking')

  useEffect(() => {
    async function run() {
      if (!id || !token) {
        setStatus('not-found')
        return
      }

      const { data, error } = await supabase.rpc('cancel_booking', {
        p_booking_id: id,
        p_token: token,
      })

      if (error) {
        setStatus('error')
        return
      }

      setStatus(data ? 'cancelled' : 'not-found')
    }

    run()
  }, [id, token])

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      {status === 'checking' && <p className="text-brand-text-muted">Cancelling your appointment…</p>}
      {status === 'cancelled' && (
        <>
          <h1 className="mb-2 text-xl font-semibold text-brand-text">Appointment cancelled</h1>
          <p className="text-brand-text-muted">Your slot has been released and is now available for others to book.</p>
        </>
      )}
      {status === 'not-found' && (
        <>
          <h1 className="mb-2 text-xl font-semibold text-brand-text">Nothing to cancel</h1>
          <p className="text-brand-text-muted">
            This link is invalid or the appointment was already cancelled.
          </p>
        </>
      )}
      {status === 'error' && (
        <>
          <h1 className="mb-2 text-xl font-semibold text-brand-text">Something went wrong</h1>
          <p className="text-brand-text-muted">Please try again in a moment, or contact us directly.</p>
        </>
      )}
    </div>
  )
}
