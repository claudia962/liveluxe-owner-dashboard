import { redirect } from "next/navigation";
import { ChangePassword } from "@/components/ChangePassword";
import { SectionTitle } from "@/components/ui";
import { getCurrentProfile, listingIdsFor } from "@/lib/auth";
import { getListings } from "@/lib/hostaway";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile — LiveLuxe Owner Portal" };

export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const ids = listingIdsFor(profile);
  const allListings = await getListings();
  const myListings = profile.is_admin
    ? allListings
    : allListings.filter((l) => ids.includes(l.id));

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="font-heading text-2xl font-bold text-charcoal">Profile</h1>

      <section className="ll-card">
        <SectionTitle>Account</SectionTitle>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Name" value={profile.name} />
          <Field label="Email" value={profile.email} />
          <Field label="Role" value={profile.is_admin ? "Administrator" : "Owner"} />
          <Field
            label="Properties"
            value={profile.is_admin ? "All portfolio properties" : String(ids.length)}
          />
        </dl>
      </section>

      <section className="ll-card">
        <SectionTitle>
          {profile.is_admin ? "Portfolio properties" : "Your properties"}
        </SectionTitle>
        {myListings.length === 0 ? (
          <p className="text-sm text-charcoal/50">No properties linked yet.</p>
        ) : (
          <ul className="divide-y divide-charcoal/5">
            {myListings.map((l) => (
              <li key={l.id} className="py-3">
                <p className="font-medium text-charcoal">{l.name}</p>
                <p className="text-sm text-charcoal/55">
                  {[l.address, l.city].filter(Boolean).join(", ") || `Listing #${l.id}`}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ll-card">
        <SectionTitle>Change password</SectionTitle>
        <ChangePassword />
      </section>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="ll-label">{label}</dt>
      <dd className="font-medium text-charcoal">{value}</dd>
    </div>
  );
}
