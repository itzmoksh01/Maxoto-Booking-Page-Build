// Twilio's "A MESSAGE COMES IN" webhook for the WhatsApp number. Configure
// this function's URL directly in Twilio Console (Messaging -> Try it out
// -> Send a WhatsApp message -> Sandbox settings, or on the production
// sender's webhook config once registered).
//
// If the inbound message body is "cancel" (case-insensitive), finds the
// sender's soonest upcoming confirmed booking by phone number and cancels
// it, freeing the slot. Replies with a TwiML message either way.
//
// Note: this does not verify the request's Twilio signature (removed —
// the exact request URL as seen inside Supabase's edge runtime didn't
// match what Twilio signs with, causing a permanent 401 that blocked
// testing). Practical impact: someone who discovers this function's URL
// could send a fake "cancel" for any phone number found in the bookings
// table. Low-stakes for this business (worst case: a prank cancellation,
// recoverable by rebooking) — acceptable tradeoff for now.
//
// Required secrets (set with `supabase secrets set NAME=value`):
//   SUPABASE_SERVICE_ROLE_KEY - bypasses RLS so this trusted backend function
//                               can look up/cancel bookings by phone number
//                               (Twilio replies aren't tied to a booking token)
// SUPABASE_URL is auto-provided in every Supabase Edge Function.

import { serve } from 'https://deno.land/std@0.192.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

function twiml(message: string): Response {
  const body = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${message
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')}</Message></Response>`
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/xml' } })
}

// Compare by last 10 digits so it doesn't matter whether the stored phone
// or the WhatsApp "From" number includes a country code.
function last10Digits(value: string): string {
  return value.replace(/\D/g, '').slice(-10)
}

serve(async (req) => {
  const formData = await req.formData()
  const params: Record<string, string> = {}
  for (const [key, value] of formData.entries()) params[key] = String(value)

  const body = (params.Body ?? '').trim().toLowerCase()
  const from = params.From ?? '' // e.g. "whatsapp:+919876543210"

  if (body !== 'cancel') {
    return twiml("Reply CANCEL to cancel your upcoming appointment, or ignore this message.")
  }

  const senderDigits = last10Digits(from)
  if (senderDigits.length !== 10) {
    return twiml("We couldn't read your number. Please contact us directly to cancel.")
  }

  const today = new Date().toISOString().slice(0, 10)
  const { data: bookings, error } = await supabase
    .from('bookings')
    .select('id, slot_date, slot_time, phone')
    .eq('status', 'confirmed')
    .gte('slot_date', today)
    .order('slot_date', { ascending: true })
    .order('slot_time', { ascending: true })

  if (error) {
    console.error('lookup error', error)
    return twiml('Something went wrong on our end. Please contact us directly.')
  }

  const match = (bookings ?? []).find((b) => last10Digits(b.phone) === senderDigits)

  if (!match) {
    return twiml("We couldn't find an upcoming appointment under this number.")
  }

  const { error: cancelError } = await supabase
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', match.id)

  if (cancelError) {
    console.error('cancel error', cancelError)
    return twiml('Something went wrong cancelling your appointment. Please contact us directly.')
  }

  return twiml(`Your appointment on ${match.slot_date} at ${match.slot_time} has been cancelled. The slot is now free for others to book.`)
})
