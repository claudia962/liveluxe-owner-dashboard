import Link from "next/link";
import { format, subMonths, addMonths } from "date-fns";
import { MetricCard } from "@/components/MetricCard";
import { RevenueChart } from "@/components/RevenueChart";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState, SectionTitle } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import { getListings, getReservationsForListings } from "@/lib/hostaway";
import { buildDashboardSummary } from "@/lib/dashboard";
import { resolveScope } from "@/lib/scope";
import { formatCurrency, formatDate, formatPercent, maskGuestName } from "@/lib/format";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const scope = resolveScope(profile, searchParams);
  const now = new Date();

  const [reservations, listings] = await Promise.all([
    getReservationsForListings(scope.listingIds, {
      arrivalStartDate: format(subMonths(now, 6), "yyyy-MM-dd"),
      arrivalEndDate: format(addMonths(now, 12), "yyyy-MM-dd"),
    }),
    getListings(),
  ]);

  const scopedListings = listings.filter((l) => scope.listingIds.includes(l.id));
  const summary = buildDashboardSummary(reservations, scope.listingIds.length, now);

  const propertyLabel = scope.isAdminView
    ? scope.selectedOwnerEmail
      ? scopedListings.map((l) => l.name).join(", ") || `${scope.listingIds.length} properties`
      : `${scope.listingIds.length} properties across the portfolio`
    : scopedListings[0]?.address ||
      scopedListings.map((l) => l.name).join(", ") ||
      "Your property";

  return (
    <div className="space-y-8">
      {/* Welcome banner */}
      <section className="rounded-2xl bg-charcoal px-6 py-7 text-white">
        <p className="text-sm text-white/60">
          {format(now, "EEEE, d MMMM yyyy")}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold sm:text-3xl">
          Welcome back, {profile.name.split(" ")[0] || profile.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-white/70">{propertyLabel}</p>
      </section>

      {/* Metric cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          label="This month revenue"
          value={formatCurrency(summary.monthRevenue, summary.currency)}
          sublabel={format(now, "MMMM yyyy")}
          accent
        />
        <MetricCard label="Occupancy" value={formatPercent(summary.occupancyPct)} sublabel="This month" />
        <MetricCard label="Total bookings" value={summary.totalBookings} sublabel="Active reservations" />
        <MetricCard
          label="Next booking"
          value={summary.nextBooking ? formatDate(summary.nextBooking.arrivalDate, "d MMM") : "—"}
          sublabel={
            summary.nextBooking
              ? `${maskGuestName(summary.nextBooking.guestName)} · ${summary.nextBooking.nights}n`
              : "Nothing upcoming"
          }
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Revenue chart */}
        <section className="ll-card lg:col-span-2">
          <SectionTitle>Monthly revenue</SectionTitle>
          {summary.monthly.some((m) => m.revenue > 0) ? (
            <RevenueChart data={summary.monthly} currency={summary.currency} />
          ) : (
            <EmptyState
              title="No revenue data yet"
              description="Once bookings come through Hostaway, your monthly revenue will appear here."
            />
          )}
        </section>

        {/* Quick actions */}
        <section className="ll-card">
          <SectionTitle>Quick actions</SectionTitle>
          <div className="space-y-3">
            <Link href="/book-stay" className="ll-btn-primary w-full">
              Book an owner stay
            </Link>
            <Link href="/messages" className="ll-btn-secondary w-full">
              Message the team
            </Link>
            <Link href="/financials" className="ll-btn-secondary w-full">
              Download statement
            </Link>
          </div>
        </section>
      </div>

      {/* Upcoming bookings */}
      <section className="ll-card">
        <SectionTitle
          action={
            <Link href="/bookings" className="text-sm font-medium text-brass hover:text-brass-dark">
              View all
            </Link>
          }
        >
          Upcoming bookings
        </SectionTitle>
        {summary.upcoming.length === 0 ? (
          <EmptyState title="No upcoming bookings" description="New reservations will show up here." />
        ) : (
          <ul className="divide-y divide-charcoal/5">
            {summary.upcoming.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium text-charcoal">
                    {maskGuestName(r.guestName)}
                  </p>
                  <p className="text-xs text-charcoal/50">
                    {formatDate(r.arrivalDate)} → {formatDate(r.departureDate)} · {r.nights}{" "}
                    {r.nights === 1 ? "night" : "nights"} · {r.channelName}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <span className="hidden sm:block">
                    <StatusBadge status={r.status} />
                  </span>
                  <span className="font-heading font-semibold text-charcoal">
                    {formatCurrency(r.ownerPayout, r.currency)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
