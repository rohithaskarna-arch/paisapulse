"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatINR, paiseToRupees } from "@/lib/money";
import type { CategoryBreakdown } from "@/lib/types";

export function CategoryDonut({
  data,
  totalPaise,
  height = 240,
}: {
  data: CategoryBreakdown[];
  totalPaise: number;
  height?: number;
}) {
  const chartData = data.slice(0, 7).map((item) => ({
    name: item.name,
    value: paiseToRupees(item.amountPaise),
    color: item.color,
    percentage: item.percentage,
  }));
  const other = data.slice(7).reduce((sum, item) => sum + item.amountPaise, 0);
  if (other > 0) {
    chartData.push({
      name: "Other",
      value: paiseToRupees(other),
      color: "#9ba9bf",
      percentage: totalPaise > 0 ? (other / totalPaise) * 100 : 0,
    });
  }

  if (chartData.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-sm text-ink-400"
        style={{ height }}
      >
        No spending in this period yet.
      </div>
    );
  }

  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius="62%"
            outerRadius="86%"
            paddingAngle={2.5}
            stroke="none"
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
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
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="eyebrow text-ink-300">Total</span>
        <span className="mt-1.5 text-[22px] font-extrabold tracking-[-0.04em] text-ink-950">
          {formatINR(totalPaise, { compact: totalPaise > 10_000_000 })}
        </span>
      </div>
    </div>
  );
}
