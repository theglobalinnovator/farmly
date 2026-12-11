// src/components/dashboard/SalesChart.tsx
// Uses Recharts (npm i recharts). Colours come from the theme tokens, so it follows light/dark mode.
"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNaira } from "@/lib/utils";

export interface MonthPoint {
  month: string;
  amount: number;
  orders: number;
}

const compactNaira = (n: number) =>
  n >= 1_000_000 ? `₦${(n / 1_000_000).toFixed(1)}m` : n >= 1000 ? `₦${Math.round(n / 1000)}k` : `₦${n}`;

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { payload: MonthPoint }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-2xl border border-line bg-surface px-3 py-2 text-sm text-ink shadow-lg">
      <p className="font-bold">{label}</p>
      <p className="tabular-nums">{formatNaira(p.amount)}</p>
      <p className="text-xs text-muted">
        {p.orders} order{p.orders === 1 ? "" : "s"}
      </p>
    </div>
  );
}

export default function SalesChart({ data }: { data: MonthPoint[] }) {
  return (
    <div className="h-64 w-full" role="img" aria-label="Bar chart of order value for each of the last six months">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} />
          <YAxis
            tickFormatter={compactNaira}
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: "var(--muted)", fontSize: 12 }}
          />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<ChartTip />} />
          <Bar dataKey="amount" fill="var(--harvest)" radius={[8, 8, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}