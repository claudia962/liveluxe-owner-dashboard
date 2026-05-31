import { redirect } from "next/navigation";
import { BookStay } from "@/components/BookStay";
import { getCurrentProfile } from "@/lib/auth";
import { getListings } from "@/lib/hostaway";
import { resolveScope } from "@/lib/scope";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book a Stay — LiveLuxe Owner Portal" };

export default async function BookStayPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const scope = resolveScope(profile, searchParams);
  const allListings = await getListings();
  const listings = scope.listingIds
    .map((id) => {
      const match = allListings.find((l) => l.id === id);
      return { id, name: match?.name ?? `Property ${id}` };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-charcoal">Book an owner stay</h1>
        <p className="mt-1 text-sm text-charcoal/60">{scope.label}</p>
      </div>
      <BookStay listings={listings} />
    </div>
  );
}
