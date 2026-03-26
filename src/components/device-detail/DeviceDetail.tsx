"use client";

import React from "react";
import {
  X,
  Cpu,
  MemoryStick,
  HardDrive,
  Wifi,
  Thermometer,
  Clock,
  MapPin,
  Tag,
  RotateCw,
  Power,
  Terminal,
  Wrench,
  Download,
  Trash2,
} from "lucide-react";
import {
  cn,
  formatPercent,
  formatLatency,
  formatUptime,
  formatRelativeTime,
} from "@/lib/utils";
import { useDeviceStore } from "@/lib/store/device-store";
import { useUIStore } from "@/lib/store/ui-store";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { MetricChart } from "@/components/charts/MetricChart";
import { ALERT_THRESHOLDS } from "@/lib/constants";
import type { DeviceAction } from "@/lib/types";

interface DeviceDetailProps {
  onAction: (deviceId: string, action: DeviceAction) => void;
}

const actions: {
  action: DeviceAction;
  label: string;
  icon: typeof RotateCw;
  variant: string;
}[] = [
  {
    action: "restart",
    label: "Restart",
    icon: RotateCw,
    variant: "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20",
  },
  {
    action: "shutdown",
    label: "Shutdown",
    icon: Power,
    variant: "bg-red-500/10 text-red-500 hover:bg-red-500/20",
  },
  {
    action: "send_command",
    label: "Command",
    icon: Terminal,
    variant: "bg-green-500/10 text-green-500 hover:bg-green-500/20",
  },
  {
    action: "run_diagnostic",
    label: "Diagnose",
    icon: Wrench,
    variant: "bg-orange-500/10 text-orange-500 hover:bg-orange-500/20",
  },
  {
    action: "update_firmware",
    label: "Update",
    icon: Download,
    variant: "bg-purple-500/10 text-purple-500 hover:bg-purple-500/20",
  },
  {
    action: "clear_cache",
    label: "Clear Cache",
    icon: Trash2,
    variant: "bg-gray-500/10 text-gray-400 hover:bg-gray-500/20",
  },
];

export function DeviceDetail({ onAction }: DeviceDetailProps) {
  const focusedDeviceId = useUIStore((s) => s.focusedDeviceId);
  const isOpen = useUIStore((s) => s.isDetailPanelOpen);
  const setFocusedDevice = useUIStore((s) => s.setFocusedDevice);
  const device = useDeviceStore((s) =>
    focusedDeviceId ? s.devices[focusedDeviceId] : undefined,
  );
  const history = useDeviceStore((s) =>
    focusedDeviceId ? s.metricsHistory[focusedDeviceId] : undefined,
  );

  if (!isOpen || !device || !focusedDeviceId) return null;

  return (
    <div className="fixed right-0 top-0 bottom-0 w-[480px] bg-surface-0 border-l border-border z-40 flex flex-col shadow-xl animate-slide-in overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <StatusBadge status={device.status} size="md" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-text-primary truncate">
              {device.name}
            </h2>
            <p className="text-2xs text-text-tertiary">{device.id}</p>
          </div>
        </div>
        <button
          onClick={() => setFocusedDevice(null)}
          className="p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Info Grid */}
        <div className="p-4 border-b border-border">
          <div className="grid grid-cols-2 gap-3">
            <InfoItem
              icon={<MapPin size={12} />}
              label="Region"
              value={device.region}
            />
            <InfoItem
              icon={<Tag size={12} />}
              label="Group"
              value={device.group}
            />
            <InfoItem
              icon={<Cpu size={12} />}
              label="Type"
              value={device.type.replace("-", " ")}
            />
            <InfoItem
              icon={<Clock size={12} />}
              label="Uptime"
              value={formatUptime(device.metrics.uptime)}
            />
            <InfoItem
              icon={<Wifi size={12} />}
              label="IP"
              value={device.ip}
              mono
            />
            <InfoItem
              icon={<Clock size={12} />}
              label="Last Heartbeat"
              value={formatRelativeTime(device.lastHeartbeat)}
            />
          </div>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 mt-3">
            {device.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-surface-2 text-2xs text-text-secondary"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Current Metrics */}
        <div className="p-4 border-b border-border">
          <h3 className="text-xs font-semibold text-text-secondary mb-3">
            Current Metrics
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <MetricBar
              label="CPU"
              value={device.metrics.cpu}
              icon={<Cpu size={11} />}
            />
            <MetricBar
              label="Memory"
              value={device.metrics.memory}
              icon={<MemoryStick size={11} />}
            />
            <MetricBar
              label="Disk"
              value={device.metrics.disk}
              icon={<HardDrive size={11} />}
            />
            <MetricBar
              label="Temp"
              value={device.metrics.temperature}
              max={100}
              unit="°C"
              icon={<Thermometer size={11} />}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
            <div>
              <span className="text-text-tertiary">Latency: </span>
              <span className="font-mono text-text-primary">
                {formatLatency(device.metrics.networkLatency)}
              </span>
            </div>
            <div>
              <span className="text-text-tertiary">Network In: </span>
              <span className="font-mono text-text-primary">
                {device.metrics.networkIn.toFixed(1)} Mbps
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-b border-border">
          <h3 className="text-xs font-semibold text-text-secondary mb-3">
            Actions
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {actions.map(({ action, label, icon: Icon, variant }) => (
              <button
                key={action}
                onClick={() => onAction(device.id, action)}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg text-2xs font-medium transition-colors",
                  variant,
                )}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Charts */}
        {history && history.length > 2 && (
          <div className="p-4 space-y-3">
            <h3 className="text-xs font-semibold text-text-secondary">
              Metric History
            </h3>
            <MetricChart
              data={history}
              dataKey="cpu"
              label="CPU Usage"
              color="#6366f1"
              unit="%"
              warningThreshold={ALERT_THRESHOLDS.cpu.warning}
              criticalThreshold={ALERT_THRESHOLDS.cpu.critical}
              height={140}
            />
            <MetricChart
              data={history}
              dataKey="memory"
              label="Memory Usage"
              color="#8b5cf6"
              unit="%"
              warningThreshold={ALERT_THRESHOLDS.memory.warning}
              criticalThreshold={ALERT_THRESHOLDS.memory.critical}
              height={140}
            />
            <MetricChart
              data={history}
              dataKey="networkLatency"
              label="Network Latency"
              color="#06b6d4"
              unit="ms"
              warningThreshold={ALERT_THRESHOLDS.networkLatency.warning}
              criticalThreshold={ALERT_THRESHOLDS.networkLatency.critical}
              height={140}
            />
            <MetricChart
              data={history}
              dataKey="temperature"
              label="Temperature"
              color="#f97316"
              unit="°C"
              warningThreshold={ALERT_THRESHOLDS.temperature.warning}
              criticalThreshold={ALERT_THRESHOLDS.temperature.critical}
              height={140}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function InfoItem({
  icon,
  label,
  value,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-text-tertiary">{icon}</span>
      <div className="min-w-0">
        <p className="text-2xs text-text-tertiary">{label}</p>
        <p
          className={cn(
            "text-xs text-text-primary truncate",
            mono && "font-mono",
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

function MetricBar({
  label,
  value,
  max = 100,
  unit = "%",
  icon,
}: {
  label: string;
  value: number;
  max?: number;
  unit?: string;
  icon: React.ReactNode;
}) {
  const pct = (value / max) * 100;
  const barColor =
    pct >= 90
      ? "bg-severity-critical"
      : pct >= 75
        ? "bg-severity-warning"
        : "bg-brand-500";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1 text-2xs text-text-tertiary">
          {icon}
          {label}
        </div>
        <span className="text-2xs font-mono text-text-primary">
          {value.toFixed(1)}
          {unit}
        </span>
      </div>
      <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            barColor,
          )}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}
