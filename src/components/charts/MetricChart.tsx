"use client";

import React, { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { cn } from "@/lib/utils";
import type { MetricSnapshot } from "@/lib/types";

interface MetricChartProps {
  data: MetricSnapshot[];
  dataKey: keyof MetricSnapshot;
  label: string;
  color: string;
  unit?: string;
  warningThreshold?: number;
  criticalThreshold?: number;
  height?: number;
}

export const MetricChart = React.memo(function MetricChart({
  data,
  dataKey,
  label,
  color,
  unit = "%",
  warningThreshold,
  criticalThreshold,
  height = 180,
}: MetricChartProps) {
  const chartData = useMemo(() => {
    return data.map((d, i) => ({
      index: i,
      value: d[dataKey] as number,
      time: new Date(d.timestamp).toLocaleTimeString("en-US", {
        minute: "2-digit",
        second: "2-digit",
      }),
    }));
  }, [data, dataKey]);

  const currentValue = chartData[chartData.length - 1]?.value ?? 0;
  const currentColor =
    criticalThreshold && currentValue >= criticalThreshold
      ? "#ef4444"
      : warningThreshold && currentValue >= warningThreshold
        ? "#f59e0b"
        : color;

  return (
    <div className="bg-surface-1 border border-border rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-medium text-text-secondary">{label}</h3>
        <span
          className="text-lg font-semibold font-mono"
          style={{ color: currentColor }}
        >
          {typeof currentValue === "number"
            ? currentValue.toFixed(1)
            : currentValue}
          <span className="text-xs text-text-tertiary ml-0.5">{unit}</span>
        </span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart
          data={chartData}
          margin={{ top: 5, right: 5, bottom: 5, left: -20 }}
        >
          <defs>
            <linearGradient
              id={`gradient-${dataKey}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={color} stopOpacity={0.15} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--border-subtle)"
            horizontal
            vertical={false}
          />
          {warningThreshold && (
            <CartesianGrid
              y={warningThreshold}
              strokeDasharray="4 4"
              stroke="#f59e0b"
              strokeOpacity={0.3}
            />
          )}
          <XAxis
            dataKey="time"
            tick={{ fontSize: 9, fill: "var(--text-tertiary)" }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 9, fill: "var(--text-tertiary)" }}
            axisLine={false}
            tickLine={false}
            domain={[0, "auto"]}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface-2)",
              border: "1px solid var(--border-color)",
              borderRadius: "8px",
              fontSize: "11px",
              padding: "6px 10px",
            }}
            labelStyle={{ color: "var(--text-tertiary)", fontSize: "10px" }}
            formatter={(value: number) => [`${value.toFixed(1)}${unit}`, label]}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={currentColor}
            strokeWidth={1.5}
            fill={`url(#gradient-${dataKey})`}
            dot={false}
            animationDuration={0}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});
