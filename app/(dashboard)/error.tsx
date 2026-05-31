"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="py-10">
      <ErrorState
        title="We couldn't load this page"
        description="There was a problem fetching your data. This is often temporary — please try again."
        onRetry={reset}
      />
    </div>
  );
}
