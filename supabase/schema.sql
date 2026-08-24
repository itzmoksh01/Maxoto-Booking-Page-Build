-- Slot Booking System schema
-- Run this in the Supabase SQL editor (or via `supabase db push`) on a fresh project.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Services (the "enhance parts" / work types customers can book)
-- ---------------------------------------------------------------------------
create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bookings — one row per booked 1-hour slot
-- ---------------------------------------------------------------------------
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  slot_time time not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed')),
  customer_name text not null,
  phone text not null,
  email text,
  vehicle_make text,
  vehicle_model text,
  vehicle_reg text,
  vehicle_year smallint,
  fuel_type text check (fuel_type in ('Petrol', 'Diesel', 'CNG', 'EV', 'Hybrid')),
  transmission_type text check (transmission_type in ('Automatic', 'Manual')),
  improvement_goal text check (
    improvement_goal in ('Better Performance', 'Better Fuel Efficiency', 'Both Performance & Efficiency')
  ),
  preferred_contact_time text check (
    preferred_contact_time in (
      '9:00 AM – 10:00 AM',
      '11:00 AM – 12:00 PM',
      '1:00 PM – 2:00 PM',
      '3:00 PM – 4:00 PM',
      '5:00 PM – 6:00 PM'
    )
  ),
  -- Not exact-value constrained: the app's dropdown already restricts this
  -- to one location, and enforcing an exact-string match here proved too
  -- fragile to survive copy/paste through a browser and SQL editor.
  location text,
  service_id uuid references services(id),
  notes text,
  created_at timestamptz not null default now()
);

-- Safe to re-run on an already-deployed database that predates these columns.
alter table bookings add column if not exists vehicle_year smallint;
alter table bookings add column if not exists fuel_type text;
alter table bookings add column if not exists transmission_type text;
alter table bookings add column if not exists improvement_goal text;
alter table bookings add column if not exists preferred_contact_time text;
alter table bookings add column if not exists location text;

-- Drop any pre-existing exact-match constraint on location BEFORE
-- normalizing old rows below — otherwise the update itself would violate
-- whatever constraint was already active from an earlier schema run.
alter table bookings drop constraint if exists bookings_location_check;

-- Normalize any existing non-null location value (e.g. old test rows) to the
-- current address. No CHECK constraint enforces this going forward — the
-- app's dropdown already restricts entry to this one value.
update bookings
set location = E'VMAX AUTOTECH PRIVATE LIMITED\nMain G.T. Karnal Road, NH-1\nOpposite All India Radio Station\nDelhi - 110036'
where location is not null;

alter table bookings drop constraint if exists bookings_fuel_type_check;
alter table bookings
  add constraint bookings_fuel_type_check check (fuel_type in ('Petrol', 'Diesel', 'CNG', 'EV', 'Hybrid'));

alter table bookings drop constraint if exists bookings_transmission_type_check;
alter table bookings
  add constraint bookings_transmission_type_check check (transmission_type in ('Automatic', 'Manual'));

alter table bookings drop constraint if exists bookings_improvement_goal_check;
alter table bookings
  add constraint bookings_improvement_goal_check check (
    improvement_goal in ('Better Performance', 'Better Fuel Efficiency', 'Both Performance & Efficiency')
  );

alter table bookings drop constraint if exists bookings_preferred_contact_time_check;
alter table bookings
  add constraint bookings_preferred_contact_time_check check (
    preferred_contact_time in (
      '9:00 AM – 10:00 AM',
      '11:00 AM – 12:00 PM',
      '1:00 PM – 2:00 PM',
      '3:00 PM – 4:00 PM',
      '5:00 PM – 6:00 PM'
    )
  );

-- Slot must be within business hours (09:00–17:00 start, 1-hour slots, last start 17:00 -> ends 18:00)
-- and on the hour only.
do $$ begin
  alter table bookings
    add constraint slot_time_within_hours
    check (
      slot_time >= time '09:00' and
      slot_time <= time '17:00' and
      extract(minute from slot_time) = 0
    );
exception when duplicate_object then null;
end $$;

-- Prevent double-booking: only one non-cancelled booking per date+time.
create unique index if not exists one_active_booking_per_slot
  on bookings (slot_date, slot_time)
  where (status <> 'cancelled');

create index if not exists bookings_slot_date_idx on bookings (slot_date);

-- ---------------------------------------------------------------------------
-- Blocked slots — admin can block a specific hour, or a whole day (slot_time null)
-- ---------------------------------------------------------------------------
create table if not exists blocked_slots (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  slot_time time, -- null = entire day blocked
  reason text,
  created_at timestamptz not null default now(),
  unique (slot_date, slot_time)
);

create index if not exists blocked_slots_slot_date_idx on blocked_slots (slot_date);

-- ---------------------------------------------------------------------------
-- Public-safe view: exposes only what the client needs to render availability,
-- never customer PII (name/phone/email/vehicle details).
-- ---------------------------------------------------------------------------
create or replace view slot_availability as
select slot_date, slot_time, 'booked'::text as reason
from bookings
where status <> 'cancelled'
union all
select slot_date, slot_time, coalesce(reason, 'blocked') as reason
from blocked_slots;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table services enable row level security;
alter table bookings enable row level security;
alter table blocked_slots enable row level security;

-- services: anyone can read active services; only authenticated (admin) manage them
drop policy if exists "services are publicly readable" on services;
create policy "services are publicly readable" on services
  for select to anon, authenticated
  using (active = true or auth.role() = 'authenticated');

drop policy if exists "admin manage services" on services;
create policy "admin manage services" on services
  for insert to authenticated with check (true);
drop policy if exists "admin update services" on services;
create policy "admin update services" on services
  for update to authenticated using (true);
drop policy if exists "admin delete services" on services;
create policy "admin delete services" on services
  for delete to authenticated using (true);

-- bookings: public can create a booking, but cannot read other customers' data.
-- Admin (authenticated) can read/update/delete everything.
drop policy if exists "public can create booking" on bookings;
create policy "public can create booking" on bookings
  for insert to anon, authenticated
  with check (status = 'confirmed');

drop policy if exists "admin can read bookings" on bookings;
create policy "admin can read bookings" on bookings
  for select to authenticated using (true);

drop policy if exists "admin can update bookings" on bookings;
create policy "admin can update bookings" on bookings
  for update to authenticated using (true);

drop policy if exists "admin can delete bookings" on bookings;
create policy "admin can delete bookings" on bookings
  for delete to authenticated using (true);

-- blocked_slots: public can read (to know what's unavailable), only admin can manage
drop policy if exists "blocked slots are publicly readable" on blocked_slots;
create policy "blocked slots are publicly readable" on blocked_slots
  for select to anon, authenticated using (true);

drop policy if exists "admin manage blocked slots" on blocked_slots;
create policy "admin manage blocked slots" on blocked_slots
  for insert to authenticated with check (true);
drop policy if exists "admin update blocked slots" on blocked_slots;
create policy "admin update blocked slots" on blocked_slots
  for update to authenticated using (true);
drop policy if exists "admin delete blocked slots" on blocked_slots;
create policy "admin delete blocked slots" on blocked_slots
  for delete to authenticated using (true);

-- Note: `slot_availability` is a plain view over RLS-protected tables. Since it
-- selects no PII columns, grant it directly to anon/authenticated.
grant select on slot_availability to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Seed a couple of example services (edit/remove as needed)
-- ---------------------------------------------------------------------------
insert into services (name, description) values
  ('Alloy Wheel Upgrade', 'Fitting of aftermarket alloy wheels'),
  ('ECU Remap / Performance Tune', 'Engine control unit performance tuning'),
  ('Body Kit Installation', 'Fitting of body kit / spoiler / styling parts'),
  ('Suspension Upgrade', 'Lowering springs / coilover installation'),
  ('Exhaust System Upgrade', 'Aftermarket exhaust fitting')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Self-serve cancellation: each booking gets an unguessable token. The
-- public "cancel my booking" link carries (id, token) and calls the
-- cancel_booking() function below — never a direct table UPDATE — so an
-- anon visitor can only cancel the one booking they were emailed the link
-- for, not any booking in the table.
-- ---------------------------------------------------------------------------
alter table bookings add column if not exists cancel_token uuid not null default gen_random_uuid();

create or replace function public.cancel_booking(p_booking_id uuid, p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_matched boolean;
begin
  update bookings
  set status = 'cancelled'
  where id = p_booking_id
    and cancel_token = p_token
    and status = 'confirmed'
  returning true into v_matched;

  return coalesce(v_matched, false);
end;
$$;

grant execute on function public.cancel_booking(uuid, uuid) to anon, authenticated;
