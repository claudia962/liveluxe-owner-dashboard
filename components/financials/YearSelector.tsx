"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function YearSelector({ year, years }: { year: number; years: number[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <label className="flex items-center gap-2 text-sm text-charcoal/60 no-print">
      <span>Year</span>
      <select
        value={String(year)}
        onChange={(e) => onChange(e.target.value)}
        className="ll-input w-28 py-2"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </label>
  );
}
