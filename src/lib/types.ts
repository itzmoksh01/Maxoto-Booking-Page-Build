export type BookingStatus = 'confirmed' | 'cancelled' | 'completed'
export type FuelType = 'Petrol' | 'Diesel' | 'CNG' | 'EV' | 'Hybrid'
export type TransmissionType = 'Automatic' | 'Manual'
export type ImprovementGoal = 'Better Performance' | 'Better Fuel Efficiency' | 'Both Performance & Efficiency'
export type Location =
  'VMAX AUTOTECH PRIVATE LIMITED\nMain G.T. Karnal Road, NH-1\nOpposite All India Radio Station\nDelhi - 110036'
export type PreferredContactTime =
  | '9:00 AM – 10:00 AM'
  | '11:00 AM – 12:00 PM'
  | '1:00 PM – 2:00 PM'
  | '3:00 PM – 4:00 PM'
  | '5:00 PM – 6:00 PM'

export interface Service {
  id: string
  name: string
  description: string | null
  active: boolean
  created_at: string
}

export interface Booking {
  id: string
  slot_date: string // YYYY-MM-DD
  slot_time: string // HH:MM:SS
  status: BookingStatus
  customer_name: string
  phone: string
  email: string | null
  vehicle_make: string | null
  vehicle_model: string | null
  vehicle_reg: string | null
  vehicle_year: number | null
  fuel_type: FuelType | null
  transmission_type: TransmissionType | null
  improvement_goal: ImprovementGoal | null
  preferred_contact_time: PreferredContactTime | null
  location: Location | null
  service_id: string | null
  notes: string | null
  cancel_token: string
  created_at: string
}

export interface BlockedSlot {
  id: string
  slot_date: string
  slot_time: string | null // null = whole day blocked
  reason: string | null
  created_at: string
}

export interface SlotAvailabilityRow {
  slot_date: string
  slot_time: string
  reason: string
}

export type NewBooking = Pick<
  Booking,
  | 'slot_date'
  | 'slot_time'
  | 'customer_name'
  | 'phone'
  | 'email'
  | 'vehicle_make'
  | 'vehicle_model'
  | 'vehicle_reg'
  | 'vehicle_year'
  | 'fuel_type'
  | 'transmission_type'
  | 'improvement_goal'
  | 'location'
  | 'service_id'
  | 'notes'
>
