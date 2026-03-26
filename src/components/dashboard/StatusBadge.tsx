"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { DeviceStatus } from "@/lib/types";

const statusConfig: Record<
  DeviceStatus,
  { label: string; dotClass: string; bgClass: string }
> = {
  online: {
    label: "Online",
    dotClass: "bg-status-online",
    bgClass: "bg-status-online/10 text-status-online",
  },
  offline: {
    label: "Offline",
    dotClass: "bg-status-offline",
    bgClass: "bg-status-offline/10 text-status-offline",
  },
  degraded: {
    label: "Degraded",
    dotClass: "bg-status-degraded",
    bgClass: "bg-status-degraded/10 text-status-degraded",
  },
  maintenance: {
    label: "Maintenance",
    dotClass: "bg-status-maintenance",
    bgClass: "bg-status-maintenance/10 text-status-maintenance",
  },
};

interface StatusBadgeProps {
  status: DeviceStatus;
  size?: "sm" | "md";
  showDot?: boolean;
}

export const StatusBadge = React.memo(function StatusBadge({
  status,
  size = "sm",
  showDot = true,
}: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-medium",
        config.bgClass,
        size === "sm" ? "px-2 py-0.5 text-2xs" : "px-2.5 py-1 text-xs",
      )}
    >
      {showDot && (
        <span
          className={cn(
            "rounded-full flex-shrink-0",
            config.dotClass,
            size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2",
            status === "online" && "animate-pulse-dot",
          )}
        />
      )}
      {config.label}
    </span>
  );
});
