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

export function IncomeExpenseChart({
  data,
  height = 280,
}: {
  data: Array<{ label: string; incomePaise: number; spentPaise: number }>;
  height?: number;
}) {
  const chartData = data.map((item) => ({
    label: item.label,
    income: paiseToRupees(item.incomePaise),
    spent: paiseToRupees(item.spentPaise),
  }));
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={4}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={12} />
          <YAxis
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) =>
              value >= 100000
                ? `₹${(Number(value) / 100000).toFixed(1)}L`
                : value >= 1000
                  ? `₹${Math.round(Number(value) / 1000)}k`
                  : `₹${value}`
            }
            width={58}
          />
          <Tooltip
            cursor={{ fill: "rgba(11,21,38,.03)" }}
            contentStyle={{
              borderRadius: 16,
              border: "1px solid rgba(11,21,38,.08)",
              boxShadow: "0 18px 44px rgba(8,17,31,.12)",
              fontSize: 12,
            }}
            formatter={(value: unknown, name: unknown) => [
              formatINR(Math.round(Number(value) * 100)),
              name === "income" ? "Income" : "Spent",
            ]}
          />
          <Bar dataKey="income" fill="#c8d0dc" radius={[7, 7, 0, 0]} maxBarSize={26} />
          <Bar dataKey="spent" fill="#0a9166" radius={[7, 7, 0, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
