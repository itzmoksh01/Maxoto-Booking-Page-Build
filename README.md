# Slot Booking System

A 1-hour slot booking app (9 AM–6 PM) for a vehicle enhancement shop, with a public booking
page and an admin dashboard to manage bookings and block out slots/days.

- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4
- **Backend:** Supabase (Postgres + Auth) — no custom server needed
- **Hosting:** Netlify

## 1. Set up Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase SQL editor, run `supabase/schema.sql` from this repo. It creates:
   - `services` — the list of bookable services/parts
   - `bookings` — one row per booked slot, with a unique constraint on `(slot_date, slot_time)`
     so two customers can never double-book the same hour
   - `blocked_slots` — admin-blocked hours or whole days
   - `slot_availability` — a public-safe view (no customer data) used by the client to know
     which slots are taken
   - Row Level Security policies: anyone can create a booking or read availability; only
     authenticated users (admins) can read booking details, cancel bookings, or manage blocks
3. Create an admin login: Supabase dashboard → **Authentication → Users → Add user**. There is
   no public sign-up screen — only accounts created here can log into `/admin`.
4. Grab your project URL and anon public key from **Project Settings → API**.

## 2. Local development

```bash
cp .env.example .env
# edit .env with your Supabase URL + anon key
npm install
npm run dev
```

- Client booking page: `/`
- Admin login: `/admin`
- Admin dashboard: `/admin/dashboard` (requires login)

## 3. Branding

Themed for **Maxoto** — dark, high-contrast, red accent (`#ed222d`), condensed uppercase headings
(Oswald) over Poppins body text. Source and derived brand assets live in `public/brand/` (see
`public/brand/README.md` for what each file is and how it's used). All colors/fonts are CSS
variables in `src/index.css` (`:root` block), so a future brand refresh only touches that file
plus the assets in `public/brand/` — no component changes needed.

## 4. Deploy to Netlify

1. Push this repo to GitHub (or another Git provider).
2. In Netlify: **Add new site → Import an existing project**, pick this repo.
3. Build settings are already defined in `netlify.toml` (`npm run build`, publish `dist`).
4. In **Site configuration → Environment variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy. The SPA redirect in `netlify.toml` makes client-side routing (`/admin`, etc.) work on
   refresh/direct links.

## Notes on how double-booking is prevented

The booking form inserts directly into `bookings` from the browser using the Supabase anon key.
A partial unique index (`one_active_booking_per_slot`) on `(slot_date, slot_time)` for
non-cancelled bookings means that if two people try to book the same hour at the same time,
the database rejects the second insert — the UI catches that error, tells the customer the slot
was just taken, and refreshes availability.
