const STYLES: Record<string, string> = {
  new: "bg-emerald-50 text-emerald-700",
  modified: "bg-amber-50 text-amber-700",
  confirmed: "bg-emerald-50 text-emerald-700",
  completed: "bg-charcoal/5 text-charcoal/70",
  pending: "bg-amber-50 text-amber-700",
  cancelled: "bg-red-50 text-red-700",
  declined: "bg-red-50 text-red-700",
  ownerstay: "bg-brass/10 text-brass-dark",
  approved: "bg-emerald-50 text-emerald-700",
};

function labelFor(status: string): string {
  if (status === "ownerStay") return "Owner stay";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function StatusBadge({ status }: { status: string }) {
  const key = status.toLowerCase();
  const style = STYLES[key] ?? "bg-charcoal/5 text-charcoal/70";
  return <span className={`ll-badge ${style}`}>{labelFor(status)}</span>;
}
