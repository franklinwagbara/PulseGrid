"use client";

import React, { useCallback, useMemo } from "react";
import {
  cn,
  formatPercent,
  formatLatency,
  formatRelativeTime,
} from "@/lib/utils";
import { useDeviceStore } from "@/lib/store/device-store";
import { useUIStore } from "@/lib/store/ui-store";
import { StatusBadge } from "./StatusBadge";
import { Sparkline } from "@/components/charts/Sparkline";
import type { Device } from "@/lib/types";
import { ALERT_THRESHOLDS, SPARKLINE_POINTS } from "@/lib/constants";

interface DeviceRowProps {
  device: Device;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onFocus: (id: string) => void;
  style?: React.CSSProperties;
}

export const DeviceRow = React.memo(function DeviceRow({
  device,
  isSelected,
  onSelect,
  onFocus,
  style,
}: DeviceRowProps) {
  const history = useDeviceStore((s) => s.metricsHistory[device.id]);

  const cpuHistory = useMemo(
    () => (history || []).slice(-SPARKLINE_POINTS).map((s) => s.cpu),
    [history],
  );
  const memHistory = useMemo(
    () => (history || []).slice(-SPARKLINE_POINTS).map((s) => s.memory),
    [history],
  );
  const latHistory = useMemo(
    () => (history || []).slice(-SPARKLINE_POINTS).map((s) => s.networkLatency),
    [history],
  );

  const handleClick = useCallback(
    () => onFocus(device.id),
    [device.id, onFocus],
  );
  const handleCheckbox = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelect(device.id);
    },
    [device.id, onSelect],
  );

  const cpuSeverity =
    device.metrics.cpu >= ALERT_THRESHOLDS.cpu.critical
      ? "text-severity-critical"
      : device.metrics.cpu >= ALERT_THRESHOLDS.cpu.warning
        ? "text-severity-warning"
        : "text-text-primary";

  const memSeverity =
    device.metrics.memory >= ALERT_THRESHOLDS.memory.critical
      ? "text-severity-critical"
      : device.metrics.memory >= ALERT_THRESHOLDS.memory.warning
        ? "text-severity-warning"
        : "text-text-primary";

  return (
    <div
      style={style}
      onClick={handleClick}
      className={cn(
        "flex items-center gap-0 px-3 border-b border-border/50 cursor-pointer transition-colors hover:bg-surface-1",
        isSelected && "bg-brand-600/5 hover:bg-brand-600/10",
      )}
    >
      {/* Checkbox */}
      <div
        className="w-8 flex-shrink-0 flex items-center"
        onClick={handleCheckbox}
      >
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => {}}
          className="w-3.5 h-3.5 rounded border-border accent-brand-600 cursor-pointer"
        />
      </div>

      {/* Status + Name */}
      <div className="flex items-center gap-2.5 min-w-0 w-[200px] flex-shrink-0">
        <StatusBadge status={device.status} size="sm" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-primary truncate">
            {device.name}
          </p>
          <p className="text-2xs text-text-tertiary truncate">{device.ip}</p>
        </div>
      </div>

      {/* Type */}
      <div className="w-[90px] flex-shrink-0 hidden lg:block">
        <span className="text-2xs text-text-secondary capitalize">
          {device.type.replace("-", " ")}
        </span>
      </div>

      {/* Region */}
      <div className="w-[100px] flex-shrink-0 hidden xl:block">
        <span className="text-2xs text-text-secondary font-mono">
          {device.region}
        </span>
      </div>

      {/* CPU */}
      <div className="w-[140px] flex-shrink-0 flex items-center gap-2">
        <span
          className={cn("text-xs font-mono w-[42px] text-right", cpuSeverity)}
        >
          {formatPercent(device.metrics.cpu, 0)}
        </span>
        <Sparkline
          data={cpuHistory}
          width={70}
          height={20}
          color="#6366f1"
          warningThreshold={ALERT_THRESHOLDS.cpu.warning}
          criticalThreshold={ALERT_THRESHOLDS.cpu.critical}
        />
      </div>

      {/* Memory */}
      <div className="w-[140px] flex-shrink-0 flex items-center gap-2 hidden md:flex">
        <span
          className={cn("text-xs font-mono w-[42px] text-right", memSeverity)}
        >
          {formatPercent(device.metrics.memory, 0)}
        </span>
        <Sparkline
          data={memHistory}
          width={70}
          height={20}
          color="#8b5cf6"
          warningThreshold={ALERT_THRESHOLDS.memory.warning}
          criticalThreshold={ALERT_THRESHOLDS.memory.critical}
        />
      </div>

      {/* Latency */}
      <div className="w-[130px] flex-shrink-0 items-center gap-2 hidden lg:flex">
        <span className="text-xs font-mono text-text-primary w-[42px] text-right">
          {formatLatency(device.metrics.networkLatency)}
        </span>
        <Sparkline
          data={latHistory}
          width={60}
          height={20}
          color="#06b6d4"
          warningThreshold={ALERT_THRESHOLDS.networkLatency.warning}
          criticalThreshold={ALERT_THRESHOLDS.networkLatency.critical}
        />
      </div>

      {/* Disk */}
      <div className="w-[60px] flex-shrink-0 hidden xl:block">
        <div className="flex items-center gap-1.5">
          <div className="flex-1 h-1.5 bg-surface-3 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                device.metrics.disk >= 90
                  ? "bg-severity-critical"
                  : device.metrics.disk >= 75
                    ? "bg-severity-warning"
                    : "bg-brand-500",
              )}
              style={{ width: `${device.metrics.disk}%` }}
            />
          </div>
          <span className="text-2xs font-mono text-text-tertiary">
            {Math.round(device.metrics.disk)}%
          </span>
        </div>
      </div>

      {/* Last Heartbeat */}
      <div className="w-[70px] flex-shrink-0 text-right hidden md:block">
        <span className="text-2xs text-text-tertiary">
          {formatRelativeTime(device.lastHeartbeat)}
        </span>
      </div>
    </div>
  );
});
