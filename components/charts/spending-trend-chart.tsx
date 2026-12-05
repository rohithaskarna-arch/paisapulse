"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR, paiseToRupees } from "@/lib/money";

export function SpendingTrendChart({
  data,
  height = 260,
  showIncome = false,
}: {
  data: Array<{
    label: string;
    spentPaise: number;
    incomePaise?: number;
    fullLabel?: string;
  }>;
  height?: number;
  showIncome?: boolean;
}) {
  const chartData = data.map((item) => ({
    ...item,
    spent: paiseToRupees(item.spentPaise),
    income: paiseToRupees(item.incomePaise ?? 0),
  }));
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="spentGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10a878" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#10a878" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c6aef" stopOpacity={0.16} />
              <stop offset="100%" stopColor="#7c6aef" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tickMargin={12}
            minTickGap={18}
          />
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
            cursor={{ stroke: "rgba(11,21,38,.12)", strokeWidth: 1 }}
            contentStyle={{
              borderRadius: 16,
              border: "1px solid rgba(11,21,38,.08)",
              boxShadow: "0 18px 44px rgba(8,17,31,.12)",
              fontSize: 12,
            }}
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload?.fullLabel ??
              payload?.[0]?.payload?.label ??
              ""
            }
            formatter={(value: unknown, name: unknown) => [
              formatINR(Math.round(Number(value) * 100)),
              name === "spent" ? "Spent" : "Income",
            ]}
          />
          {showIncome ? (
            <Area
              type="monotone"
              dataKey="income"
              stroke="#7c6aef"
              strokeWidth={1.8}
              fill="url(#incomeGradient)"
              dot={false}
            />
          ) : null}
          <Area
            type="monotone"
            dataKey="spent"
            stroke="#0a9166"
            strokeWidth={2.4}
            fill="url(#spentGradient)"
            dot={false}
            activeDot={{ r: 4, fill: "#0a9166", stroke: "#fff", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
