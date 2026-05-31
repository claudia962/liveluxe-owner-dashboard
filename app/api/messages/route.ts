import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/messages?ownerId=<uuid>
 * Returns the message thread for an owner. Owners only ever see their own;
 * admins may pass any ownerId. Also marks the counterparty's messages as read.
 */
export async function GET(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const requestedOwnerId = searchParams.get("ownerId");
  const ownerId = profile.is_admin ? requestedOwnerId : profile.id;

  if (!ownerId) {
    return NextResponse.json({ error: "ownerId is required" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db
    .from("messages")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("[api/messages] GET:", error);
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }

  // Mark the other party's unread messages as read for this reader.
  const counterparty = profile.is_admin ? "owner" : "admin";
  await db
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("owner_id", ownerId)
    .eq("sender", counterparty)
    .is("read_at", null);

  return NextResponse.json({ messages: data ?? [] });
}

/**
 * POST /api/messages  { ownerId?, body }
 * Owners post to their own thread (sender=owner); admins post to a given
 * owner's thread (sender=admin).
 */
export async function POST(request: Request) {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let payload: { ownerId?: string; body?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const body = (payload.body ?? "").trim();
  if (!body) return NextResponse.json({ error: "Message body is required" }, { status: 400 });
  if (body.length > 4000) {
    return NextResponse.json({ error: "Message too long" }, { status: 400 });
  }

  const ownerId = profile.is_admin ? payload.ownerId : profile.id;
  if (!ownerId) {
    return NextResponse.json({ error: "ownerId is required" }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db
    .from("messages")
    .insert({
      owner_id: ownerId,
      sender: profile.is_admin ? "admin" : "owner",
      body,
    })
    .select()
    .single();

  if (error) {
    console.error("[api/messages] POST:", error);
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }

  return NextResponse.json({ message: data }, { status: 201 });
}
