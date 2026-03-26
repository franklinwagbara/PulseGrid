"use client";

import React from "react";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Wifi,
  MonitorCheck,
  MonitorX,
  AlertTriangle,
  Server,
} from "lucide-react";
import { cn, formatPercent, formatLatency, formatCompact } from "@/lib/utils";
import { useDeviceStore } from "@/lib/store/device-store";
import { useAlertStore } from "@/lib/store/alert-store";

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  subValue?: string;
  trend?: "up" | "down" | "neutral";
  color?: string;
}

function StatCard({ icon, label, value, subValue, color }: StatCardProps) {
  return (
    <div className="bg-surface-1 border border-border rounded-xl p-4 flex items-start gap-3 min-w-0">
      <div
        className={cn(
          "p-2 rounded-lg flex-shrink-0",
          color || "bg-brand-600/10 text-brand-500",
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-2xs text-text-tertiary font-medium uppercase tracking-wider">
          {label}
        </p>
        <p className="text-xl font-semibold text-text-primary mt-0.5 truncate">
          {value}
        </p>
        {subValue && (
          <p className="text-2xs text-text-tertiary mt-0.5">{subValue}</p>
        )}
      </div>
    </div>
  );
}

export function MetricsSummary() {
  const aggregated = useDeviceStore((s) => s.aggregated);
  const alertCount = useAlertStore(
    (s) =>
      s.alerts.filter((a) => !a.acknowledged && a.severity === "critical")
        .length,
  );

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3">
      <StatCard
        icon={<Server size={16} />}
        label="Total Devices"
        value={formatCompact(aggregated.totalDevices)}
        color="bg-brand-600/10 text-brand-500"
      />
      <StatCard
        icon={<MonitorCheck size={16} />}
        label="Online"
        value={formatCompact(aggregated.totalOnline)}
        subValue={
          aggregated.totalDevices > 0
            ? `${((aggregated.totalOnline / aggregated.totalDevices) * 100).toFixed(1)}%`
            : "—"
        }
        color="bg-status-online/10 text-status-online"
      />
      <StatCard
        icon={<MonitorX size={16} />}
        label="Offline"
        value={formatCompact(aggregated.totalOffline)}
        color="bg-status-offline/10 text-status-offline"
      />
      <StatCard
        icon={<AlertTriangle size={16} />}
        label="Degraded"
        value={formatCompact(aggregated.totalDegraded)}
        color="bg-status-degraded/10 text-status-degraded"
      />
      <StatCard
        icon={<Cpu size={16} />}
        label="Avg CPU"
        value={formatPercent(aggregated.avgCpu)}
        subValue={`P95: ${formatPercent(aggregated.p95Cpu)}`}
        color="bg-blue-500/10 text-blue-500"
      />
      <StatCard
        icon={<MemoryStick size={16} />}
        label="Avg Memory"
        value={formatPercent(aggregated.avgMemory)}
        subValue={`P95: ${formatPercent(aggregated.p95Memory)}`}
        color="bg-purple-500/10 text-purple-500"
      />
      <StatCard
        icon={<Wifi size={16} />}
        label="Avg Latency"
        value={formatLatency(aggregated.avgLatency)}
        subValue={`P95: ${formatLatency(aggregated.p95Latency)}`}
        color="bg-cyan-500/10 text-cyan-500"
      />
      <StatCard
        icon={<AlertTriangle size={16} />}
        label="Critical Alerts"
        value={alertCount.toString()}
        color="bg-severity-critical/10 text-severity-critical"
      />
    </div>
  );
}
