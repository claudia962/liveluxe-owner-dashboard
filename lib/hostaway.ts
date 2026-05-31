/**
 * Hostaway API client (server-only).
 *
 * Auth note: despite the spec's shorthand ("Bearer token = HOSTAWAY_API_KEY"),
 * the Hostaway public API actually uses OAuth2 client-credentials:
 *   POST /v1/accessTokens  (client_id = account id, client_secret = api key)
 *     -> { access_token, expires_in }
 * We exchange once and cache the bearer token in memory until it nears expiry.
 *
 * Every function degrades gracefully: on error it logs and returns an empty
 * result rather than throwing, so a flaky upstream never blanks the whole page.
 */
import "server-only";
import { requireEnv } from "@/lib/env";
import type {
  CalendarDay,
  FinancialBreakdown,
  Listing,
  Reservation,
} from "@/lib/types";

const BASE_URL = "https://api.hostaway.com/v1";

/** LiveLuxe management fee as a fraction of gross. Override via env to match the
 * real contract rate — this default is a placeholder for the financials view. */
export const LIVELUXE_FEE_PCT = Number(process.env.LIVELUXE_MGMT_FEE_PCT ?? "0.20");

// ---------------------------------------------------------------------------
// Coercion helpers — Hostaway responses are loosely typed and fields drift.
// ---------------------------------------------------------------------------
type Raw = Record<string, unknown>;

function num(v: unknown, fallback = 0): number {
  const n = typeof v === "string" ? parseFloat(v) : (v as number);
  return Number.isFinite(n) ? (n as number) : fallback;
}
function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

// ---------------------------------------------------------------------------
// Token management
// ---------------------------------------------------------------------------
let cachedToken: { token: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const accountId = requireEnv("HOSTAWAY_ACCOUNT_ID");
  const apiKey = requireEnv("HOSTAWAY_API_KEY");

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: accountId,
    client_secret: apiKey,
    scope: "general",
  });

  const res = await fetch(`${BASE_URL}/accessTokens`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Cache-Control": "no-cache",
    },
    body,
    // Token endpoint should never be cached by Next's fetch cache.
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Hostaway auth failed (${res.status}): ${await res.text()}`);
  }

  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) throw new Error("Hostaway auth: no access_token in response");

  cachedToken = {
    token: json.access_token,
    expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000,
  };
  return cachedToken.token;
}

async function hostawayGet<T = unknown>(
  path: string,
  params?: Record<string, string | number | undefined>,
): Promise<T[]> {
  const token = await getAccessToken();
  const url = new URL(`${BASE_URL}${path}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache",
    },
    // Revalidate every 5 minutes — booking data isn't real-time critical.
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`Hostaway GET ${path} failed (${res.status}): ${await res.text()}`);
  }

  const json = (await res.json()) as { result?: unknown };
  const result = json.result;
  if (Array.isArray(result)) return result as T[];
  if (result) return [result as T];
  return [];
}

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------
function mapListing(raw: Raw): Listing {
  return {
    id: num(raw.id),
    name: str(raw.name) ?? str(raw.internalListingName) ?? `Listing ${num(raw.id)}`,
    address: str(raw.address),
    city: str(raw.city),
    thumbnailUrl: str(raw.thumbnailUrl),
    bedroomsNumber: raw.bedroomsNumber != null ? num(raw.bedroomsNumber) : null,
  };
}

function mapReservation(raw: Raw): Reservation {
  const gross = num(raw.totalPrice);
  const cleaning = num(raw.cleaningFee);
  const platformFees = num(raw.channelCommissionAmount) + num(raw.hostawayCommission);
  const liveluxeFee = +(gross * LIVELUXE_FEE_PCT).toFixed(2);
  const ownerPayout = Math.max(0, +(gross - platformFees - liveluxeFee - cleaning).toFixed(2));

  return {
    id: num(raw.id),
    listingId: num(raw.listingMapId) || num(raw.listingId),
    listingName: str(raw.listingName),
    guestName: str(raw.guestName) ?? str(raw.guestFirstName),
    channelName: str(raw.channelName) ?? str(raw.source) ?? "Direct",
    status: str(raw.status) ?? "new",
    arrivalDate: str(raw.arrivalDate) ?? "",
    departureDate: str(raw.departureDate) ?? "",
    nights: num(raw.nights),
    totalPrice: gross,
    ownerPayout,
    currency: str(raw.currency) ?? "AUD",
  };
}

function mapCalendarDay(raw: Raw): CalendarDay {
  const rawStatus = (str(raw.status) ?? "available").toLowerCase();
  const isAvailable = num(raw.isAvailable, 1) === 1 && rawStatus === "available";
  let status: CalendarDay["status"] = "available";
  if (rawStatus.includes("reserv")) status = "reserved";
  else if (!isAvailable) status = "blocked";
  return {
    date: str(raw.date) ?? "",
    status,
    price: raw.price != null ? num(raw.price) : null,
    isAvailable,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export async function getListings(): Promise<Listing[]> {
  try {
    const rows = await hostawayGet<Raw>("/listings", { limit: 500 });
    return rows.map(mapListing);
  } catch (err) {
    console.error("[hostaway] getListings:", err);
    return [];
  }
}

export async function getListing(listingId: number): Promise<Listing | null> {
  try {
    const rows = await hostawayGet<Raw>(`/listings/${listingId}`);
    return rows[0] ? mapListing(rows[0]) : null;
  } catch (err) {
    console.error("[hostaway] getListing:", err);
    return null;
  }
}

export async function getReservationsForListing(
  listingId: number,
  opts: { arrivalStartDate?: string; arrivalEndDate?: string; limit?: number } = {},
): Promise<Reservation[]> {
  try {
    const rows = await hostawayGet<Raw>("/reservations", {
      listingId,
      limit: opts.limit ?? 200,
      arrivalStartDate: opts.arrivalStartDate,
      arrivalEndDate: opts.arrivalEndDate,
      sortOrder: "arrivalDate",
    });
    return rows.map(mapReservation).filter((r) => r.arrivalDate);
  } catch (err) {
    console.error(`[hostaway] getReservationsForListing(${listingId}):`, err);
    return [];
  }
}

/** Fetch reservations across many listings (admin / multi-property owners). */
export async function getReservationsForListings(
  listingIds: number[],
  opts: { arrivalStartDate?: string; arrivalEndDate?: string; limit?: number } = {},
): Promise<Reservation[]> {
  const batches = await Promise.all(
    listingIds.map((id) => getReservationsForListing(id, opts)),
  );
  return batches
    .flat()
    .sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));
}

export async function getCalendar(
  listingId: number,
  startDate: string,
  endDate: string,
): Promise<CalendarDay[]> {
  try {
    const rows = await hostawayGet<Raw>(`/listings/${listingId}/calendar`, {
      startDate,
      endDate,
    });
    return rows.map(mapCalendarDay).filter((d) => d.date);
  } catch (err) {
    console.error(`[hostaway] getCalendar(${listingId}):`, err);
    return [];
  }
}

/** Aggregate a financial breakdown from a set of reservations. */
export function summariseFinancials(
  reservations: Reservation[],
  currency = "AUD",
): FinancialBreakdown {
  const grossBooking = reservations.reduce((s, r) => s + r.totalPrice, 0);
  const cleaning = 0; // captured inside payout derivation; shown separately when available
  const liveluxeFee = +(grossBooking * LIVELUXE_FEE_PCT).toFixed(2);
  const netToOwner = reservations.reduce((s, r) => s + r.ownerPayout, 0);
  const platformFees = +(grossBooking - liveluxeFee - cleaning - netToOwner).toFixed(2);
  return {
    grossBooking: +grossBooking.toFixed(2),
    platformFees: Math.max(0, platformFees),
    liveluxeFee,
    cleaning,
    netToOwner: +netToOwner.toFixed(2),
    currency,
  };
}

/** Active/non-cancelled reservations only. */
export function isActiveReservation(r: Reservation): boolean {
  return r.status !== "cancelled" && r.status !== "declined" && r.status !== "expired";
}
