import type { ReactNode } from "react";

export function MetricCard({
  label,
  value,
  sublabel,
  accent = false,
}: {
  label: string;
  value: ReactNode;
  sublabel?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`ll-card animate-fade-in ${
        accent ? "bg-cream/70 ring-1 ring-brass/20" : ""
      }`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">
        {label}
      </p>
      <p className="mt-2 font-heading text-2xl font-bold text-charcoal">{value}</p>
      {sublabel ? <p className="mt-1 text-xs text-charcoal/50">{sublabel}</p> : null}
    </div>
  );
}
