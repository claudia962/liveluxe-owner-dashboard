"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";
import type { MonthlyRevenuePoint } from "@/lib/types";

export function RevenueChart({
  data,
  currency = "AUD",
}: {
  data: MonthlyRevenuePoint[];
  currency?: string;
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#13101010" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 12, fill: "#13101099" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fontSize: 11, fill: "#13101099" }}
            tickFormatter={(v) => formatCurrency(Number(v), currency).replace(/\.\d+/, "")}
          />
          <Tooltip
            cursor={{ fill: "#AF722510" }}
            formatter={(value) => [formatCurrency(Number(value), currency), "Revenue"]}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #13101015",
              fontSize: 12,
              fontFamily: "var(--font-body)",
            }}
          />
          <Bar dataKey="revenue" fill="#AF7225" radius={[6, 6, 0, 0]} maxBarSize={48} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
