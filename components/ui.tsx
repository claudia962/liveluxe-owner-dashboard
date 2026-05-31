import type { ReactNode } from "react";

export function SectionTitle({
  children,
  action,
}: {
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="font-heading text-lg font-bold text-charcoal">{children}</h2>
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`ll-skeleton rounded-lg ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="ll-card">
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="h-8 w-32" />
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon = "✦",
}: {
  title: string;
  description?: string;
  icon?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-charcoal/15 bg-white/60 px-6 py-12 text-center">
      <div className="mb-3 text-2xl text-brass">{icon}</div>
      <p className="font-heading font-semibold text-charcoal">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-charcoal/60">{description}</p>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this just now. Please try again shortly.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/60 px-6 py-10 text-center">
      <p className="font-heading font-semibold text-red-800">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-red-700/80">{description}</p>
      {onRetry ? (
        <button onClick={onRetry} className="ll-btn-secondary mt-4">
          Try again
        </button>
      ) : null}
    </div>
  );
}
