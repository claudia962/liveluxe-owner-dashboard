import { redirect } from "next/navigation";
import { format, subMonths, addMonths } from "date-fns";
import { BookingsTable } from "@/components/BookingsTable";
import { getCurrentProfile } from "@/lib/auth";
import { getReservationsForListings } from "@/lib/hostaway";
import { resolveScope } from "@/lib/scope";

export const dynamic = "force-dynamic";

export const metadata = { title: "Bookings — LiveLuxe Owner Portal" };

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const scope = resolveScope(profile, searchParams);
  const now = new Date();

  const reservations = await getReservationsForListings(scope.listingIds, {
    arrivalStartDate: format(subMonths(now, 24), "yyyy-MM-dd"),
    arrivalEndDate: format(addMonths(now, 12), "yyyy-MM-dd"),
    limit: 500,
  });

  // Newest arrivals first for the table's default view.
  const sorted = [...reservations].sort((a, b) =>
    b.arrivalDate.localeCompare(a.arrivalDate),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">Bookings</h1>
        <p className="mt-1 text-sm text-charcoal/60">{scope.label}</p>
      </div>
      <BookingsTable reservations={sorted} />
    </div>
  );
}
