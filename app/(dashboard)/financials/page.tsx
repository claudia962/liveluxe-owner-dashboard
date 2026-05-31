import { redirect } from "next/navigation";
import { format, parseISO } from "date-fns";
import { PrintButton } from "@/components/financials/PrintButton";
import { YearSelector } from "@/components/financials/YearSelector";
import { EmptyState } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import {
  LIVELUXE_FEE_PCT,
  getReservationsForListings,
  isActiveReservation,
  summariseFinancials,
} from "@/lib/hostaway";
import { resolveScope } from "@/lib/scope";
import { formatCurrency, formatCurrencyPrecise } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Financials — LiveLuxe Owner Portal" };

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

export default async function FinancialsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const scope = resolveScope(profile, searchParams);
  const currentYear = new Date().getFullYear();
  const yearParam = Number(Array.isArray(searchParams.year) ? searchParams.year[0] : searchParams.year);
  const year = Number.isFinite(yearParam) && yearParam > 2000 ? yearParam : currentYear;
  const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];

  const reservations = (
    await getReservationsForListings(scope.listingIds, {
      arrivalStartDate: `${year}-01-01`,
      arrivalEndDate: `${year}-12-31`,
      limit: 500,
    })
  ).filter(isActiveReservation);

  const breakdown = summariseFinancials(reservations);
  const currency = breakdown.currency;

  // Per-month rollup keyed by arrival month.
  const monthly = MONTHS.map((m) => {
    const rows = reservations.filter((r) => {
      try {
        return parseISO(r.arrivalDate).getMonth() === m;
      } catch {
        return false;
      }
    });
    const gross = rows.reduce((s, r) => s + r.totalPrice, 0);
    const net = rows.reduce((s, r) => s + r.ownerPayout, 0);
    return {
      month: m,
      label: format(new Date(year, m, 1), "MMMM"),
      bookings: rows.length,
      gross,
      liveluxeFee: +(gross * LIVELUXE_FEE_PCT).toFixed(2),
      net,
    };
  });

  const hasData = reservations.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-heading text-2xl font-bold text-charcoal">Financials</h1>
          <p className="mt-1 text-sm text-charcoal/60">{scope.label}</p>
        </div>
        <div className="flex items-center gap-4">
          <YearSelector year={year} years={years} />
          <PrintButton />
        </div>
      </div>

      {/* Print header (only visible when printing) */}
      <div className="print-only mb-4">
        <p className="font-heading text-xl font-bold">LiveLuxe — Owner Statement</p>
        <p className="text-sm">
          {scope.label} · {year}
        </p>
      </div>

      {!hasData ? (
        <EmptyState
          title={`No financial activity for ${year}`}
          description="Choose another year, or check back once bookings are recorded in Hostaway."
        />
      ) : (
        <>
          {/* Breakdown cards */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <BreakdownCard label="Gross bookings" value={formatCurrency(breakdown.grossBooking, currency)} />
            <BreakdownCard label="Platform fees" value={`− ${formatCurrency(breakdown.platformFees, currency)}`} />
            <BreakdownCard
              label={`LiveLuxe fee (${Math.round(LIVELUXE_FEE_PCT * 100)}%)`}
              value={`− ${formatCurrency(breakdown.liveluxeFee, currency)}`}
            />
            <BreakdownCard label="Cleaning" value={`− ${formatCurrency(breakdown.cleaning, currency)}`} />
            <BreakdownCard label="Net to owner" value={formatCurrency(breakdown.netToOwner, currency)} accent />
          </section>

          {/* Monthly statement table */}
          <section className="ll-card">
            <h2 className="mb-4 font-heading text-lg font-bold text-charcoal">
              Monthly statement · {year}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-charcoal/10 text-left text-xs uppercase tracking-wide text-charcoal/50">
                    <th className="py-2.5 pr-4 font-semibold">Month</th>
                    <th className="py-2.5 pr-4 font-semibold">Bookings</th>
                    <th className="py-2.5 pr-4 text-right font-semibold">Gross</th>
                    <th className="py-2.5 pr-4 text-right font-semibold">LiveLuxe fee</th>
                    <th className="py-2.5 text-right font-semibold">Net to owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/5">
                  {monthly.map((row) => (
                    <tr key={row.month} className={row.bookings === 0 ? "text-charcoal/40" : ""}>
                      <td className="py-2.5 pr-4 font-medium">{row.label}</td>
                      <td className="py-2.5 pr-4">{row.bookings}</td>
                      <td className="py-2.5 pr-4 text-right">{formatCurrencyPrecise(row.gross, currency)}</td>
                      <td className="py-2.5 pr-4 text-right">− {formatCurrencyPrecise(row.liveluxeFee, currency)}</td>
                      <td className="py-2.5 text-right font-semibold">{formatCurrencyPrecise(row.net, currency)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-charcoal/15 font-heading font-bold">
                    <td className="py-3 pr-4">Total</td>
                    <td className="py-3 pr-4">{reservations.length}</td>
                    <td className="py-3 pr-4 text-right">{formatCurrencyPrecise(breakdown.grossBooking, currency)}</td>
                    <td className="py-3 pr-4 text-right">− {formatCurrencyPrecise(breakdown.liveluxeFee, currency)}</td>
                    <td className="py-3 text-right">{formatCurrencyPrecise(breakdown.netToOwner, currency)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-4 text-xs text-charcoal/40">
              Figures are derived from Hostaway reservation data. The LiveLuxe management fee shown
              uses the configured rate ({Math.round(LIVELUXE_FEE_PCT * 100)}%); set
              LIVELUXE_MGMT_FEE_PCT to match your agreement. This statement is indicative and not a
              tax document.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

function BreakdownCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className={`ll-card ${accent ? "bg-cream/70 ring-1 ring-brass/20" : ""}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">{label}</p>
      <p className="mt-2 font-heading text-lg font-bold text-charcoal">{value}</p>
    </div>
  );
}
