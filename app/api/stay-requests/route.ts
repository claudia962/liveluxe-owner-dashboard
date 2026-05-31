import { NextResponse } from "next/server";
import { canAccessListing, getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyAdmin } from "@/lib/notify";

export const dynamic = "force-dynamic";

/** GET /api/stay-requests?ownerId= — list owner-stay requests. */
export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const db = createAdminClient();

  let query = db.from("owner_stay_requests").select("*").order("created_at", {
    ascending: false,
  });

  if (!profile.is_admin) {
    query = query.eq("owner_id", profile.id);
  } else {
    const ownerId = searchParams.get("ownerId");
    if (ownerId) query = query.eq("owner_id", ownerId);
  }

  const { data, error } = await query;
  if (error) {
    console.error("[api/stay-requests] GET:", error);
    return NextResponse.json({ error: "Failed to load requests" }, { status: 500 });
  }
  return NextResponse.json({ requests: data ?? [] });
}

/** POST /api/stay-requests { listingId, checkIn, checkOut, notes?, ownerId? } */
export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let payload: {
    listingId?: number;
    checkIn?: string;
    checkOut?: string;
    notes?: string;
    ownerId?: string;
  };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const listingId = Number(payload.listingId);
  const checkIn = payload.checkIn;
  const checkOut = payload.checkOut;

  if (!listingId || !checkIn || !checkOut) {
    return NextResponse.json(
      { error: "listingId, checkIn and checkOut are required" },
      { status: 400 },
    );
  }
  if (checkOut <= checkIn) {
    return NextResponse.json(
      { error: "Check-out must be after check-in" },
      { status: 400 },
    );
  }
  if (!canAccessListing(profile, listingId)) {
    return NextResponse.json(
      { error: "You don't have access to this property" },
      { status: 403 },
    );
  }

  const ownerId = profile.is_admin && payload.ownerId ? payload.ownerId : profile.id;

  const db = createAdminClient();
  const { data, error } = await db
    .from("owner_stay_requests")
    .insert({
      owner_id: ownerId,
      listing_id: listingId,
      check_in: checkIn,
      check_out: checkOut,
      notes: (payload.notes ?? "").trim() || null,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("[api/stay-requests] POST:", error);
    return NextResponse.json({ error: "Failed to submit request" }, { status: 500 });
  }

  await notifyAdmin(
    `Owner stay request — ${profile.name}`,
    `${profile.name} (${profile.email}) requested an owner stay.\n` +
      `Listing: ${listingId}\nDates: ${checkIn} → ${checkOut}\n` +
      `Notes: ${payload.notes || "(none)"}`,
  );

  return NextResponse.json({ request: data }, { status: 201 });
}

/** PATCH /api/stay-requests { id, status } — admin approve/decline. */
export async function PATCH(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!profile.is_admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let payload: { id?: string; status?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { id, status } = payload;
  if (!id || !status || !["pending", "approved", "declined"].includes(status)) {
    return NextResponse.json({ error: "Valid id and status are required" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db
    .from("owner_stay_requests")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("[api/stay-requests] PATCH:", error);
    return NextResponse.json({ error: "Failed to update request" }, { status: 500 });
  }
  return NextResponse.json({ request: data });
}
