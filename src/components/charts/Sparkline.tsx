"use client";

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  warningThreshold?: number;
  criticalThreshold?: number;
  className?: string;
}

export const Sparkline = React.memo(function Sparkline({
  data,
  width = 80,
  height = 24,
  color = "#6366f1",
  warningThreshold,
  criticalThreshold,
  className,
}: SparklineProps) {
  const path = useMemo(() => {
    if (data.length < 2) return "";

    const maxVal = Math.max(...data, 1);
    const minVal = Math.min(...data, 0);
    const range = maxVal - minVal || 1;

    const padding = 1;
    const chartW = width - padding * 2;
    const chartH = height - padding * 2;
    const step = chartW / (data.length - 1);

    const points = data.map((val, i) => {
      const x = padding + i * step;
      const y = padding + chartH - ((val - minVal) / range) * chartH;
      return { x, y };
    });

    // Build smooth path using bezier curves
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cp1x = prev.x + step * 0.4;
      const cp2x = curr.x - step * 0.4;
      d += ` C ${cp1x} ${prev.y}, ${cp2x} ${curr.y}, ${curr.x} ${curr.y}`;
    }

    return d;
  }, [data, width, height]);

  // Determine color based on last value
  const currentValue = data[data.length - 1] ?? 0;
  let strokeColor = color;
  if (criticalThreshold && currentValue >= criticalThreshold) {
    strokeColor = "#ef4444";
  } else if (warningThreshold && currentValue >= warningThreshold) {
    strokeColor = "#f59e0b";
  }

  // Area fill path
  const areaPath = useMemo(() => {
    if (!path) return "";
    const lastPoint = data.length > 0 ? width - 1 : 0;
    return `${path} L ${lastPoint} ${height - 1} L 1 ${height - 1} Z`;
  }, [path, data.length, width, height]);

  if (data.length < 2) {
    return (
      <svg
        width={width}
        height={height}
        className={cn("opacity-30", className)}
      >
        <line
          x1={0}
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke={color}
          strokeWidth={1}
          strokeDasharray="2 2"
          opacity={0.3}
        />
      </svg>
    );
  }

  return (
    <svg
      width={width}
      height={height}
      className={cn("overflow-visible", className)}
      viewBox={`0 0 ${width} ${height}`}
    >
      {/* Area fill */}
      <path d={areaPath} fill={strokeColor} opacity={0.08} />
      {/* Line */}
      <path
        d={path}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Current value dot */}
      {data.length > 1 && (
        <circle
          cx={width - 1}
          cy={(() => {
            const maxVal = Math.max(...data, 1);
            const minVal = Math.min(...data, 0);
            const range = maxVal - minVal || 1;
            return (
              1 +
              (height - 2) -
              ((currentValue - minVal) / range) * (height - 2)
            );
          })()}
          r={2}
          fill={strokeColor}
        />
      )}
    </svg>
  );
});
