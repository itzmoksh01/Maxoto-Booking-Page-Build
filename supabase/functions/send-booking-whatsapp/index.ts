// Triggered by a Supabase Database Webhook on `insert` into `bookings`.
// Sends the customer a WhatsApp confirmation via Twilio's Content API
// (an approved template, required for business-initiated WhatsApp
// messages), inviting them to reply "CANCEL" to free their slot (handled
// by the whatsapp-inbound function).
//
// The template's body should read something like:
//   "Hi {{1}}, your appointment at Maxoto Performance Labs is confirmed
//   for {{2}} at {{3}}.
//
//   Location: VMAX Autotech Pvt Ltd, Main G.T. Karnal Road, NH-1,
//   Opposite All India Radio Station, Delhi - 110036
//
//   Reply CANCEL any time before your appointment to cancel it and free
//   the slot."
// with {{1}} = customer name, {{2}} = date, {{3}} = time.
//
// Required secrets (set with `supabase secrets set NAME=value`):
//   TWILIO_ACCOUNT_SID      - Twilio Account SID
//   TWILIO_AUTH_TOKEN       - Twilio Auth Token
//   TWILIO_WHATSAPP_FROM    - e.g. "whatsapp:+14155238886" (sandbox number) or
//                             your production WhatsApp-enabled number once approved
//   WHATSAPP_TEMPLATE_SID   - the approved Content Template's SID (starts with "HX")
//   WHATSAPP_WEBHOOK_SECRET - shared secret configured on the Database
//                             Webhook's custom header, checked below so this
//                             endpoint can't be invoked by anyone who finds the URL

import { serve } from 'https://deno.land/std@0.192.0/http/server.ts'

const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID')!
const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN')!
const TWILIO_WHATSAPP_FROM = Deno.env.get('TWILIO_WHATSAPP_FROM')!
const WHATSAPP_TEMPLATE_SID = Deno.env.get('WHATSAPP_TEMPLATE_SID')!
const WEBHOOK_SECRET = Deno.env.get('WHATSAPP_WEBHOOK_SECRET')!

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

// Bookings store whatever digits the customer typed: with or without a
// country code, sometimes with a leading trunk-prefix 0. Normalize to a
// 10-digit Indian mobile number and prepend +91.
function toWhatsAppNumber(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, '')

  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1) // drop leading trunk-prefix 0
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2) // already has country code, strip it so we can re-add consistently
  }

  const withCountryCode = digits.length === 10 ? `91${digits}` : digits
  return `whatsapp:+${withCountryCode}`
}

serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return new Response('unauthorized', { status: 401 })
  }

  const payload = await req.json()
  const booking = payload.record

  if (!booking?.phone) {
    return new Response('no phone on booking, skipping', { status: 200 })
  }

  const contentVariables = JSON.stringify({
    1: booking.customer_name,
    2: formatDateLabel(booking.slot_date),
    3: formatSlotLabel(booking.slot_time),
  })

  const form = new URLSearchParams({
    To: toWhatsAppNumber(booking.phone),
    From: TWILIO_WHATSAPP_FROM,
    ContentSid: WHATSAPP_TEMPLATE_SID,
    ContentVariables: contentVariables,
  })

  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form,
    },
  )

  if (!res.ok) {
    console.error('twilio error', await res.text())
    return new Response('whatsapp send failed', { status: 502 })
  }

  return new Response('ok', { status: 200 })
})
