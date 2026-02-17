"use client"

import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import { format } from "date-fns"

interface HealthChartProps {
  readonly data: readonly Record<string, unknown>[]
  readonly dataKey: string
  readonly color: string
  readonly unit?: string
}

export function HealthChart({ data, dataKey, color, unit = "" }: HealthChartProps) {
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={[...data]} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#262630" vertical={false} />
          <XAxis
            dataKey="time"
            tickFormatter={(value: string) => format(new Date(value), "HH:mm")}
            stroke="#52525b"
            fontSize={10}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#52525b"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}${unit}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#141416",
              border: "1px solid #262630",
              borderRadius: "8px",
              fontSize: "12px",
              color: "#e4e4e7",
            }}
            labelFormatter={(value) => format(new Date(String(value)), "HH:mm:ss")}
            formatter={(value) => [`${Number(value).toFixed(1)}${unit}`, dataKey]}
          />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            fill={`url(#gradient-${dataKey})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
