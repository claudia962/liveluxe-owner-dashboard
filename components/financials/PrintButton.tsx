"use client";

export function PrintButton() {
  return (
    <button className="ll-btn-primary no-print" onClick={() => window.print()}>
      Download statement (PDF)
    </button>
  );
}
