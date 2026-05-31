/** LiveLuxe wordmark: "LIVE LUXE" with gold accent on a charcoal context. */
export function Logo({
  variant = "onDark",
  className = "",
}: {
  variant?: "onDark" | "onLight";
  className?: string;
}) {
  const liveColor = variant === "onDark" ? "text-white" : "text-charcoal";
  return (
    <span
      className={`font-heading text-lg font-extrabold uppercase tracking-[0.2em] ${className}`}
      aria-label="LiveLuxe"
    >
      <span className={liveColor}>LIVE</span>
      <span className="text-brass"> LUXE</span>
    </span>
  );
}
