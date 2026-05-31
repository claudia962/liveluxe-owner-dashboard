"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ErrorState } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { CalendarDay } from "@/lib/types";

interface ListingOption {
  id: number;
  name: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function BookStay({ listings }: { listings: ListingOption[] }) {
  const [listingId, setListingId] = useState<number | null>(listings[0]?.id ?? null);
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [calendar, setCalendar] = useState<Map<string, CalendarDay>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const [checkIn, setCheckIn] = useState<string | null>(null);
  const [checkOut, setCheckOut] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const today = format(new Date(), "yyyy-MM-dd");

  const loadCalendar = useCallback(async () => {
    if (!listingId) return;
    setLoading(true);
    setError(false);
    const start = format(startOfMonth(cursor), "yyyy-MM-dd");
    const end = format(endOfMonth(cursor), "yyyy-MM-dd");
    try {
      const res = await fetch(
        `/api/hostaway/calendar?listingId=${listingId}&start=${start}&end=${end}`,
      );
      if (!res.ok) throw new Error("calendar");
      const json = (await res.json()) as { days: CalendarDay[] };
      const map = new Map<string, CalendarDay>();
      json.days.forEach((d) => map.set(d.date, d));
      setCalendar(map);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [listingId, cursor]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const grid = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  function dayState(iso: string): "available" | "unavailable" | "outside" | "past" {
    if (iso < today) return "past";
    const day = calendar.get(iso);
    if (!day) return "unavailable";
    return day.status === "available" && day.isAvailable ? "available" : "unavailable";
  }

  function rangeIsAvailable(from: string, to: string): boolean {
    let d = parseISO(from);
    const last = parseISO(to);
    while (isBefore(d, last)) {
      const iso = format(d, "yyyy-MM-dd");
      if (dayState(iso) !== "available") return false;
      d = new Date(d.getTime() + 86_400_000);
    }
    return true;
  }

  function onDayClick(iso: string) {
    if (dayState(iso) !== "available") return;
    setSubmitError(null);
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(iso);
      setCheckOut(null);
      return;
    }
    if (iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut(null);
      return;
    }
    if (!rangeIsAvailable(checkIn, iso)) {
      setSubmitError("Some nights in that range aren't available. Pick a different range.");
      return;
    }
    setCheckOut(iso);
  }

  function isInRange(iso: string): boolean {
    if (!checkIn) return false;
    if (!checkOut) return iso === checkIn;
    return iso >= checkIn && iso <= checkOut;
  }

  async function submit() {
    if (!listingId || !checkIn || !checkOut) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/stay-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, checkIn, checkOut, notes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to submit");
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  }

  if (listings.length === 0) {
    return <ErrorState title="No property linked" description="No Hostaway listing is associated with your account yet." />;
  }

  if (submitted) {
    return (
      <div className="ll-card text-center">
        <div className="mb-3 text-2xl text-brass">✦</div>
        <h2 className="font-heading text-lg font-bold">Request sent</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-charcoal/60">
          Your owner-stay request for <strong>{formatDate(checkIn)}</strong> to{" "}
          <strong>{formatDate(checkOut)}</strong> has been sent to the LiveLuxe team. We&apos;ll
          confirm shortly.
        </p>
        <button
          className="ll-btn-secondary mt-5"
          onClick={() => {
            setSubmitted(false);
            setCheckIn(null);
            setCheckOut(null);
            setNotes("");
          }}
        >
          Make another request
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      {/* Calendar */}
      <div className="ll-card">
        {listings.length > 1 ? (
          <label className="mb-4 block">
            <span className="ll-label">Property</span>
            <select
              value={listingId ?? ""}
              onChange={(e) => {
                setListingId(Number(e.target.value));
                setCheckIn(null);
                setCheckOut(null);
              }}
              className="ll-input"
            >
              {listings.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <div className="mb-4 flex items-center justify-between">
          <button className="ll-btn-ghost" onClick={() => setCursor((c) => subMonths(c, 1))}>
            ‹ Prev
          </button>
          <span className="font-heading font-bold">{format(cursor, "MMMM yyyy")}</span>
          <button className="ll-btn-ghost" onClick={() => setCursor((c) => addMonths(c, 1))}>
            Next ›
          </button>
        </div>

        {error ? (
          <ErrorState onRetry={loadCalendar} />
        ) : (
          <>
            <div className="mb-1 grid grid-cols-7 text-center text-xs font-semibold text-charcoal/40">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className={`grid grid-cols-7 gap-1 ${loading ? "opacity-50" : ""}`}>
              {grid.map((d) => {
                const iso = format(d, "yyyy-MM-dd");
                const inMonth = d.getMonth() === cursor.getMonth();
                const state = dayState(iso);
                const selected = isInRange(iso);
                const selectable = state === "available";
                return (
                  <button
                    key={iso}
                    disabled={!selectable}
                    onClick={() => onDayClick(iso)}
                    className={[
                      "aspect-square rounded-lg text-sm transition-colors",
                      !inMonth ? "opacity-30" : "",
                      selected
                        ? "bg-brass text-white"
                        : selectable
                          ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "cursor-not-allowed bg-charcoal/5 text-charcoal/30 line-through",
                    ].join(" ")}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-charcoal/50">
              <Legend className="bg-emerald-100" label="Available" />
              <Legend className="bg-charcoal/10" label="Booked / blocked" />
              <Legend className="bg-brass" label="Your selection" />
            </div>
          </>
        )}
      </div>

      {/* Request form */}
      <div className="ll-card h-fit">
        <h2 className="font-heading text-lg font-bold">Request an owner stay</h2>
        <p className="mt-1 text-sm text-charcoal/60">
          Select your dates on the calendar, then send the request to our team.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-canvas px-3 py-2.5">
            <p className="ll-label mb-0.5">Check-in</p>
            <p className="font-medium">{checkIn ? formatDate(checkIn) : "—"}</p>
          </div>
          <div className="rounded-xl bg-canvas px-3 py-2.5">
            <p className="ll-label mb-0.5">Check-out</p>
            <p className="font-medium">{checkOut ? formatDate(checkOut) : "—"}</p>
          </div>
        </div>

        <label className="mt-4 block">
          <span className="ll-label">Notes (optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="ll-input resize-none"
            placeholder="Anything we should know about your stay?"
          />
        </label>

        {submitError ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{submitError}</p>
        ) : null}

        <button
          className="ll-btn-primary mt-4 w-full"
          disabled={!checkIn || !checkOut || submitting}
          onClick={submit}
        >
          {submitting ? "Sending…" : "Send request"}
        </button>
      </div>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`inline-block h-3 w-3 rounded ${className}`} />
      {label}
    </span>
  );
}
