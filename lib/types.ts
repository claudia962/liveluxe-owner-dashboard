/** Shared domain types used across the app, API routes, and components. */

export interface OwnerProfile {
  id: string;
  email: string;
  name: string;
  hostaway_listing_ids: number[];
  is_admin: boolean;
  created_at: string;
}

export interface Listing {
  id: number;
  name: string;
  address: string | null;
  city: string | null;
  thumbnailUrl: string | null;
  bedroomsNumber: number | null;
}

export type ReservationStatus =
  | "new"
  | "modified"
  | "cancelled"
  | "ownerStay"
  | "pending"
  | "confirmed"
  | "completed"
  | string;

export interface Reservation {
  id: number;
  listingId: number;
  listingName: string | null;
  guestName: string | null;
  channelName: string | null;
  status: ReservationStatus;
  arrivalDate: string; // YYYY-MM-DD
  departureDate: string; // YYYY-MM-DD
  nights: number;
  /** Gross amount paid by guest, in listing currency. */
  totalPrice: number;
  /** Net payout to owner after fees, when derivable. */
  ownerPayout: number;
  currency: string;
}

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  /** "available" | "blocked" | "reserved" | "ownerStay" */
  status: "available" | "blocked" | "reserved" | "ownerStay";
  price: number | null;
  isAvailable: boolean;
}

export interface MonthlyRevenuePoint {
  /** "Jan", "Feb", … */
  label: string;
  /** "2025-01" */
  month: string;
  revenue: number;
  bookings: number;
}

export interface FinancialBreakdown {
  grossBooking: number;
  platformFees: number;
  liveluxeFee: number;
  cleaning: number;
  netToOwner: number;
  currency: string;
}

export interface DashboardSummary {
  monthRevenue: number;
  occupancyPct: number;
  totalBookings: number;
  nextBooking: Reservation | null;
  monthly: MonthlyRevenuePoint[];
  upcoming: Reservation[];
  currency: string;
}

export interface Message {
  id: string;
  owner_id: string;
  sender: "owner" | "admin";
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface StayRequest {
  id: string;
  owner_id: string;
  listing_id: number;
  check_in: string;
  check_out: string;
  notes: string | null;
  status: "pending" | "approved" | "declined";
  created_at: string;
}

/** Standard envelope for our API routes. */
export interface ApiError {
  error: string;
}
