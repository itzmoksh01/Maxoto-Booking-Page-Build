// Triggered by a Supabase Database Webhook on `insert` into `bookings`.
// Sends the customer a confirmation email (via Resend) with a self-serve
// cancellation link built from the booking's id + cancel_token.
//
// Required secrets (set with `supabase secrets set NAME=value`):
//   RESEND_API_KEY   - Resend API key
//   SITE_URL         - e.g. https://your-site.netlify.app (no trailing slash)
//   FROM_EMAIL       - e.g. "Maxoto Performance <bookings@maxotoperformance.com>"
//                       until a domain is verified with Resend, use
//                       "onboarding@resend.dev" (only delivers to your own
//                       Resend account email in that case).
//   WEBHOOK_SECRET   - shared secret configured on the Database Webhook's
//                       custom header, checked below so this endpoint can't
//                       be invoked by anyone who finds the URL.

import { serve } from 'https://deno.land/std@0.192.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const SITE_URL = Deno.env.get('SITE_URL')!
const FROM_EMAIL = Deno.env.get('FROM_EMAIL') ?? 'onboarding@resend.dev'
const WEBHOOK_SECRET = Deno.env.get('WEBHOOK_SECRET')!

function formatSlotLabel(slotTime: string): string {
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

function formatDateLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}

serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return new Response('unauthorized', { status: 401 })
  }

  const payload = await req.json()
  const booking = payload.record

  if (!booking?.email) {
    return new Response('no email on booking, skipping', { status: 200 })
  }

  const cancelUrl = `${SITE_URL}/cancel/${booking.id}?token=${booking.cancel_token}`

  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2>Your appointment is confirmed</h2>
      <p><strong>${formatDateLabel(booking.slot_date)}</strong><br />${formatSlotLabel(booking.slot_time)}</p>
      <p>Vehicle: ${[booking.vehicle_make, booking.vehicle_model].filter(Boolean).join(' ')}</p>
      <p>If you need to cancel, click the link below any time before your appointment
      and your slot will be released automatically:</p>
      <p><a href="${cancelUrl}">Cancel my appointment</a></p>
    </div>
  `

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: booking.email,
      subject: 'Your booking is confirmed',
      html,
    }),
  })

  if (!res.ok) {
    console.error('resend error', await res.text())
    return new Response('email send failed', { status: 502 })
  }

  return new Response('ok', { status: 200 })
})
