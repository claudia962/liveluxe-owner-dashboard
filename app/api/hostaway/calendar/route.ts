import { NextResponse } from "next/server";
import { canAccessListing, getCurrentProfile } from "@/lib/auth";
import { getCalendar } from "@/lib/hostaway";

export const dynamic = "force-dynamic";

/**
 * GET /api/hostaway/calendar?listingId=&start=YYYY-MM-DD&end=YYYY-MM-DD
 * Returns availability for a listing the caller is allowed to see.
 */
export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const listingId = Number(searchParams.get("listingId"));
  const start = searchParams.get("start");
  const end = searchParams.get("end");

  if (!listingId || !start || !end) {
    return NextResponse.json(
      { error: "listingId, start and end are required" },
      { status: 400 },
    );
  }
  if (!canAccessListing(profile, listingId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const days = await getCalendar(listingId, start, end);
  return NextResponse.json({ days });
}
