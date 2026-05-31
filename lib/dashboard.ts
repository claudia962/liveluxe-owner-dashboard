import {
  addMonths,
  differenceInCalendarDays,
  eachMonthOfInterval,
  endOfMonth,
  format,
  max,
  min,
  parseISO,
  startOfMonth,
  subMonths,
} from "date-fns";
import { isActiveReservation } from "@/lib/hostaway";
import type { DashboardSummary, MonthlyRevenuePoint, Reservation } from "@/lib/types";

/** Nights of a reservation that fall inside [rangeStart, rangeEnd]. */
function nightsInRange(r: Reservation, rangeStart: Date, rangeEnd: Date): number {
  try {
    const arr = parseISO(r.arrivalDate);
    const dep = parseISO(r.departureDate);
    const start = max([arr, rangeStart]);
    const end = min([dep, rangeEnd]);
    return Math.max(0, differenceInCalendarDays(end, start));
  } catch {
    return 0;
  }
}

/**
 * Build the dashboard summary from a list of reservations.
 * `listingCount` is used to scale the occupancy denominator.
 */
export function buildDashboardSummary(
  reservations: Reservation[],
  listingCount: number,
  now: Date = new Date(),
): DashboardSummary {
  const active = reservations.filter(isActiveReservation);
  const currency = active[0]?.currency ?? "AUD";

  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const daysInMonth = differenceInCalendarDays(monthEnd, monthStart) + 1;

  // This month's revenue: reservations arriving this month.
  const monthRevenue = active
    .filter((r) => {
      const a = parseISO(r.arrivalDate);
      return a >= monthStart && a <= monthEnd;
    })
    .reduce((s, r) => s + r.totalPrice, 0);

  // Occupancy: booked nights this month / (days * listings).
  const bookedNights = active.reduce(
    (s, r) => s + nightsInRange(r, monthStart, addMonths(monthStart, 1)),
    0,
  );
  const denom = Math.max(1, daysInMonth * Math.max(1, listingCount));
  const occupancyPct = Math.min(100, (bookedNights / denom) * 100);

  // Upcoming bookings (arrival today or later), nearest first.
  const todayIso = format(now, "yyyy-MM-dd");
  const upcoming = active
    .filter((r) => r.arrivalDate >= todayIso)
    .sort((a, b) => a.arrivalDate.localeCompare(b.arrivalDate));

  // Monthly revenue, last 6 months including the current one.
  const months = eachMonthOfInterval({ start: subMonths(monthStart, 5), end: monthStart });
  const monthly: MonthlyRevenuePoint[] = months.map((m) => {
    const mEnd = endOfMonth(m);
    const inMonth = active.filter((r) => {
      const a = parseISO(r.arrivalDate);
      return a >= m && a <= mEnd;
    });
    return {
      label: format(m, "MMM"),
      month: format(m, "yyyy-MM"),
      revenue: +inMonth.reduce((s, r) => s + r.totalPrice, 0).toFixed(2),
      bookings: inMonth.length,
    };
  });

  return {
    monthRevenue: +monthRevenue.toFixed(2),
    occupancyPct: +occupancyPct.toFixed(0),
    totalBookings: active.length,
    nextBooking: upcoming[0] ?? null,
    monthly,
    upcoming: upcoming.slice(0, 5),
    currency,
  };
}
