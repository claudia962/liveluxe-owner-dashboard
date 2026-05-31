import { redirect } from "next/navigation";
import { MessagesThread } from "@/components/MessagesThread";
import { EmptyState } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { findOwnerByEmail } from "@/lib/owners";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages — LiveLuxe Owner Portal" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  // Owner: their own thread.
  if (!profile.is_admin) {
    return (
      <div className="space-y-6">
        <Header />
        <MessagesThread ownerId={profile.id} selfSender="owner" counterpartyName="LiveLuxe Team" />
      </div>
    );
  }

  // Admin: pick the owner via the switcher (?owner=email), resolve to profile id.
  const ownerEmail = Array.isArray(searchParams.owner) ? searchParams.owner[0] : searchParams.owner;
  if (!ownerEmail) {
    return (
      <div className="space-y-6">
        <Header />
        <EmptyState
          title="Select an owner"
          description="Choose an owner from the switcher in the header to open their conversation."
          icon="✉"
        />
      </div>
    );
  }

  const db = createAdminClient();
  const { data: ownerProfile } = await db
    .from("owner_profiles")
    .select("id")
    .eq("email", ownerEmail)
    .maybeSingle();

  const ownerName = findOwnerByEmail(ownerEmail)?.name ?? ownerEmail;

  if (!ownerProfile) {
    return (
      <div className="space-y-6">
        <Header />
        <EmptyState
          title="Owner has no account yet"
          description={`${ownerName} hasn't been provisioned in Supabase. Run the seed script to create their profile.`}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header />
      <MessagesThread ownerId={ownerProfile.id} selfSender="admin" counterpartyName={ownerName} />
    </div>
  );
}

function Header() {
  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-charcoal">Messages</h1>
      <p className="mt-1 text-sm text-charcoal/60">Chat directly with the LiveLuxe team.</p>
    </div>
  );
}
