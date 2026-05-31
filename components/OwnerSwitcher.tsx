"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OWNERS } from "@/lib/owners";

/**
 * Admin-only control to view the portal as a specific owner.
 * Drives the `?owner=<email>` query param consumed by resolveScope().
 */
export function OwnerSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = searchParams.get("owner") ?? "";

  const owners = OWNERS.filter((o) => !o.isAdmin).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  function onChange(email: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (email) params.set("owner", email);
    else params.delete("owner");
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <label className="flex items-center gap-2 text-xs text-white/70">
      <span className="hidden sm:inline">Viewing</span>
      <select
        value={current}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-[12rem] rounded-lg border border-white/15 bg-white/10 px-2 py-1.5 text-sm text-white focus:border-brass focus:outline-none"
      >
        <option value="" className="text-charcoal">
          All properties
        </option>
        {owners.map((o) => (
          <option key={o.email} value={o.email} className="text-charcoal">
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}
