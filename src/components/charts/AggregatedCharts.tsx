"use client";

import React, { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useDeviceStore } from "@/lib/store/device-store";
import { useSimulationStore } from "@/lib/store/simulation-store";

const STATUS_COLORS = {
  online: "#22c55e",
  offline: "#ef4444",
  degraded: "#f59e0b",
  maintenance: "#6366f1",
};

export function AggregatedCharts() {
  const aggregated = useDeviceStore((s) => s.aggregated);
  const simulatorStats = useSimulationStore((s) => s.simulatorStats);

  // Status distribution pie data
  const statusData = useMemo(
    () =>
      [
        {
          name: "Online",
          value: aggregated.totalOnline,
          color: STATUS_COLORS.online,
        },
        {
          name: "Offline",
          value: aggregated.totalOffline,
          color: STATUS_COLORS.offline,
        },
        {
          name: "Degraded",
          value: aggregated.totalDegraded,
          color: STATUS_COLORS.degraded,
        },
        {
          name: "Maintenance",
          value: Math.max(
            0,
            aggregated.totalDevices -
              aggregated.totalOnline -
              aggregated.totalOffline -
              aggregated.totalDegraded,
          ),
          color: STATUS_COLORS.maintenance,
        },
      ].filter((d) => d.value > 0),
    [aggregated],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Status Distribution */}
      <div className="bg-surface-1 border border-border rounded-xl p-4">
        <h3 className="text-xs font-semibold text-text-secondary mb-3">
          Device Status Distribution
        </h3>
        <div className="flex items-center gap-4">
          <div className="w-28 h-28">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={28}
                  outerRadius={48}
                  paddingAngle={2}
                  dataKey="value"
                  animationDuration={0}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--surface-2)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "8px",
                    fontSize: "11px",
                    padding: "4px 8px",
                  }}
                  formatter={(value: number, name: string) => [value, name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5">
            {statusData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-2 text-xs">
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-text-secondary">{entry.name}</span>
                <span className="font-mono text-text-primary ml-auto">
                  {entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Metric Averages */}
      <div className="bg-surface-1 border border-border rounded-xl p-4">
        <h3 className="text-xs font-semibold text-text-secondary mb-3">
          Average Metrics
        </h3>
        <div className="space-y-3">
          <MetricBar
            label="CPU"
            value={aggregated.avgCpu}
            p95={aggregated.p95Cpu}
            color="#6366f1"
          />
          <MetricBar
            label="Memory"
            value={aggregated.avgMemory}
            p95={aggregated.p95Memory}
            color="#8b5cf6"
          />
          <MetricBar label="Disk" value={aggregated.avgDisk} color="#06b6d4" />
        </div>
      </div>

      {/* Performance Stats */}
      <div className="bg-surface-1 border border-border rounded-xl p-4">
        <h3 className="text-xs font-semibold text-text-secondary mb-3">
          Streaming Performance
        </h3>
        <div className="space-y-3">
          <StatItem
            label="Messages/sec"
            value={simulatorStats.messagesPerSecond.toLocaleString()}
            description="Device updates being processed per second"
          />
          <StatItem
            label="Total Processed"
            value={simulatorStats.totalUpdates.toLocaleString()}
            description="Cumulative metric updates since start"
          />
          <StatItem
            label="Active Devices"
            value={simulatorStats.activeDevices.toLocaleString()}
            description="Devices currently sending heartbeats"
          />
          <StatItem
            label="Offline Count"
            value={simulatorStats.offlineDevices.toLocaleString()}
            description="Devices not responding"
          />
        </div>
      </div>
    </div>
  );
}

function MetricBar({
  label,
  value,
  p95,
  color,
}: {
  label: string;
  value: number;
  p95?: number;
  color: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-text-secondary">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-text-primary">
            {value.toFixed(1)}%
          </span>
          {p95 !== undefined && (
            <span className="text-2xs font-mono text-text-tertiary">
              P95: {p95.toFixed(1)}%
            </span>
          )}
        </div>
      </div>
      <div className="h-2 bg-surface-3 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, value)}%`, backgroundColor: color }}
        />
        {p95 !== undefined && (
          <div
            className="h-full rounded-full opacity-30 -mt-2"
            style={{ width: `${Math.min(100, p95)}%`, backgroundColor: color }}
          />
        )}
      </div>
    </div>
  );
}

function StatItem({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-secondary">{label}</span>
        <span className="text-xs font-mono font-semibold text-text-primary">
          {value}
        </span>
      </div>
      <p className="text-2xs text-text-tertiary mt-0.5">{description}</p>
    </div>
  );
}
