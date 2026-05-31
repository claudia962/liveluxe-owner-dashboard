/**
 * Canonical owner directory.
 *
 * The data lives in ./owners.json so it can be shared verbatim between the
 * TypeScript app and the plain-Node seed script (scripts/seed.mjs) without
 * drifting. This module wraps it with types and a couple of helpers.
 *
 * Live authorization at request time always comes from the `owner_profiles`
 * row in Supabase — this file is the seed source + reference, not the gate.
 */
import ownersData from "./owners.json";

export interface OwnerSeed {
  email: string;
  name: string;
  /** Hostaway listing IDs this owner can access. Empty + isAdmin => all. */
  listingIds: number[];
  isAdmin?: boolean;
}

export const ADMIN_EMAIL = "contact@liveluxeau.com";

export const OWNERS: OwnerSeed[] = ownersData as OwnerSeed[];

/** Distinct listing IDs across all owners — used for admin "all properties" views. */
export const ALL_LISTING_IDS: number[] = Array.from(
  new Set(OWNERS.flatMap((o) => o.listingIds)),
).sort((a, b) => a - b);

export function findOwnerByEmail(email: string): OwnerSeed | undefined {
  const normalized = email.trim().toLowerCase();
  return OWNERS.find((o) => o.email.toLowerCase() === normalized);
}
