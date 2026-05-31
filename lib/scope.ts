import { ALL_LISTING_IDS, findOwnerByEmail } from "@/lib/owners";
import { listingIdsFor } from "@/lib/auth";
import type { OwnerProfile } from "@/lib/types";

export interface ViewScope {
  listingIds: number[];
  /** Human label for the current view, e.g. "All properties" or an owner name. */
  label: string;
  /** For admins: the owner email currently being viewed, if any. */
  selectedOwnerEmail: string | null;
  isAdminView: boolean;
}

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * Resolve which listings the current request should display.
 * Admins may narrow to a single owner via `?owner=<email>`; otherwise they see
 * the whole portfolio. Non-admins are always scoped to their own listings,
 * regardless of query params (defence-in-depth).
 */
export function resolveScope(profile: OwnerProfile, searchParams: SearchParams): ViewScope {
  if (profile.is_admin) {
    const ownerEmail = firstParam(searchParams.owner);
    if (ownerEmail) {
      const owner = findOwnerByEmail(ownerEmail);
      if (owner && owner.listingIds.length > 0) {
        return {
          listingIds: owner.listingIds,
          label: owner.name,
          selectedOwnerEmail: owner.email,
          isAdminView: true,
        };
      }
    }
    return {
      listingIds: ALL_LISTING_IDS,
      label: "All properties",
      selectedOwnerEmail: null,
      isAdminView: true,
    };
  }

  return {
    listingIds: listingIdsFor(profile),
    label: profile.name,
    selectedOwnerEmail: null,
    isAdminView: false,
  };
}
