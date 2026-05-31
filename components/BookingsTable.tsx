"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { StatusBadge } from "@/components/StatusBadge";
import { EmptyState } from "@/components/ui";
import { formatCurrency, formatDate, maskGuestName } from "@/lib/format";
import type { Reservation } from "@/lib/types";

const PAGE_SIZE = 10;

export function BookingsTable({ reservations }: { reservations: Reservation[] }) {
  const [month, setMonth] = useState("all");
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    reservations.forEach((r) => {
      if (r.arrivalDate) set.add(r.arrivalDate.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [reservations]);

  const platformOptions = useMemo(
    () => Array.from(new Set(reservations.map((r) => r.channelName ?? "Direct"))).sort(),
    [reservations],
  );
  const statusOptions = useMemo(
    () => Array.from(new Set(reservations.map((r) => r.status))).sort(),
    [reservations],
  );

  const filtered = useMemo(() => {
    return reservations.filter((r) => {
      if (month !== "all" && r.arrivalDate.slice(0, 7) !== month) return false;
      if (platform !== "all" && (r.channelName ?? "Direct") !== platform) return false;
      if (status !== "all" && r.status !== status) return false;
      return true;
    });
  }, [reservations, month, platform, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function resetPageAnd<T>(setter: (v: T) => void) {
    return (v: T) => {
      setter(v);
      setPage(1);
    };
  }

  const totalPayout = filtered.reduce((s, r) => s + r.ownerPayout, 0);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <Filter label="Month" value={month} onChange={resetPageAnd(setMonth)}>
          <option value="all">All months</option>
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {format(parseISO(`${m}-01`), "MMM yyyy")}
            </option>
          ))}
        </Filter>
        <Filter label="Platform" value={platform} onChange={resetPageAnd(setPlatform)}>
          <option value="all">All platforms</option>
          {platformOptions.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Filter>
        <Filter label="Status" value={status} onChange={resetPageAnd(setStatus)}>
          <option value="all">All statuses</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Filter>
        <div className="ml-auto text-sm text-charcoal/60">
          {filtered.length} {filtered.length === 1 ? "booking" : "bookings"} ·{" "}
          <span className="font-semibold text-charcoal">{formatCurrency(totalPayout)}</span> payout
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState title="No bookings match your filters" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-charcoal/5 bg-white">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-charcoal/5 text-left text-xs uppercase tracking-wide text-charcoal/50">
                  <th className="px-4 py-3 font-semibold">Guest</th>
                  <th className="px-4 py-3 font-semibold">Dates</th>
                  <th className="px-4 py-3 font-semibold">Nights</th>
                  <th className="px-4 py-3 font-semibold">Platform</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-canvas">
                    <td className="px-4 py-3 font-medium text-charcoal">
                      {maskGuestName(r.guestName)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-charcoal/70">
                      {formatDate(r.arrivalDate, "d MMM")} → {formatDate(r.departureDate, "d MMM yyyy")}
                    </td>
                    <td className="px-4 py-3 text-charcoal/70">{r.nights}</td>
                    <td className="px-4 py-3 text-charcoal/70">{r.channelName}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-charcoal">
                      {formatCurrency(r.ownerPayout, r.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 ? (
            <div className="flex items-center justify-between">
              <button
                className="ll-btn-secondary"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span className="text-sm text-charcoal/60">
                Page {safePage} of {totalPages}
              </span>
              <button
                className="ll-btn-secondary"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Filter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col">
      <span className="ll-label">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="ll-input min-w-[10rem] py-2"
      >
        {children}
      </select>
    </label>
  );
}
