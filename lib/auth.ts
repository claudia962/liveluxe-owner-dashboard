import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ADMIN_EMAIL, ALL_LISTING_IDS } from "@/lib/owners";
import type { OwnerProfile } from "@/lib/types";

/**
 * Resolve the authenticated user's owner profile (server-side).
 * Returns null if not logged in. Falls back gracefully if the profile row is
 * missing but the user is the known admin email.
 */
export async function getCurrentProfile(): Promise<OwnerProfile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Read the profile with the service-role client to avoid RLS recursion edge
  // cases; the user identity is already established above.
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("owner_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) return profile as OwnerProfile;

  // Safety net: admin email with no row yet still gets admin access.
  if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return {
      id: user.id,
      email: user.email,
      name: "LiveLuxe Team",
      hostaway_listing_ids: [],
      is_admin: true,
      created_at: new Date().toISOString(),
    };
  }

  return null;
}

/**
 * The set of listing IDs a profile may access.
 * Admins implicitly get every listing in the portfolio.
 */
export function listingIdsFor(profile: OwnerProfile): number[] {
  if (profile.is_admin) {
    return profile.hostaway_listing_ids.length > 0
      ? profile.hostaway_listing_ids
      : ALL_LISTING_IDS;
  }
  return profile.hostaway_listing_ids;
}

/** True if the profile is allowed to view a specific listing. */
export function canAccessListing(profile: OwnerProfile, listingId: number): boolean {
  if (profile.is_admin) return true;
  return profile.hostaway_listing_ids.includes(listingId);
}
