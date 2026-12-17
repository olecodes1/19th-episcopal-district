"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { CHART_COLORS } from "./GenericBar";

interface Props {
  data: { name: string; value: number }[];
  height?: number;
  colors?: string[];
}

/** Generic donut chart with a center total. */
export default function GenericPie({ data, height = 200, colors = CHART_COLORS }: Props) {
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="62%"
            outerRadius="85%"
            paddingAngle={3}
            cornerRadius={6}
            dataKey="value"
            strokeWidth={0}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              fontSize: 12,
              boxShadow: "0 8px 24px -12px rgba(16,24,40,0.2)",
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-2xl font-extrabold text-slate-900">{total.toLocaleString()}</span>
        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wide">Total</span>
      </div>
    </div>
  );
}
