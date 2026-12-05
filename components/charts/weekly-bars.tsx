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
import { formatINR, paiseToRupees } from "@/lib/money";

export function WeeklyBars({
  data,
  height = 220,
}: {
  data: Array<{ label: string; spentPaise: number }>;
  height?: number;
}) {
  const chartData = data.map((item) => ({
    label: item.label,
    spent: paiseToRupees(item.spentPaise),
  }));
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={12} />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `₹${Math.round(Number(value) / 1000)}k`}
            width={52}
          />
          <Tooltip
            cursor={{ fill: "rgba(11,21,38,.03)" }}
            contentStyle={{
              borderRadius: 16,
              border: "1px solid rgba(11,21,38,.08)",
              boxShadow: "0 18px 44px rgba(8,17,31,.12)",
              fontSize: 12,
            }}
            formatter={(value: unknown) => [
              formatINR(Math.round(Number(value) * 100)),
              "Spent",
            ]}
          />
          <Bar dataKey="spent" fill="#7c6aef" radius={[7, 7, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
