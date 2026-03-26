"use client";

import React from "react";
import { RotateCw, Power, Terminal, Wrench, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/lib/store/ui-store";
import type { DeviceAction } from "@/lib/types";

interface BulkActionsProps {
  onAction: (deviceIds: string[], action: DeviceAction) => void;
}

export function BulkActions({ onAction }: BulkActionsProps) {
  const selectedDeviceIds = useUIStore((s) => s.selectedDeviceIds);
  const clearSelection = useUIStore((s) => s.clearSelection);

  if (selectedDeviceIds.size === 0) return null;

  const ids = Array.from(selectedDeviceIds);

  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-brand-600/5 border border-brand-500/20 rounded-xl animate-slide-up">
      <span className="text-xs text-text-secondary">
        <strong className="text-brand-500">{ids.length}</strong> device
        {ids.length !== 1 ? "s" : ""} selected
      </span>

      <div className="w-px h-4 bg-border mx-1" />

      <button
        onClick={() => onAction(ids, "restart")}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs font-medium bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-colors"
      >
        <RotateCw size={11} />
        Restart All
      </button>
      <button
        onClick={() => onAction(ids, "shutdown")}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs font-medium bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors"
      >
        <Power size={11} />
        Shutdown All
      </button>
      <button
        onClick={() => onAction(ids, "send_command")}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs font-medium bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors"
      >
        <Terminal size={11} />
        Send Command
      </button>
      <button
        onClick={() => onAction(ids, "run_diagnostic")}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs font-medium bg-orange-500/10 text-orange-500 hover:bg-orange-500/20 transition-colors"
      >
        <Wrench size={11} />
        Diagnose
      </button>

      <div className="flex-1" />

      <button
        onClick={clearSelection}
        className="flex items-center gap-1 px-2 py-1 rounded-md text-2xs text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
      >
        <XCircle size={11} />
        Clear
      </button>
    </div>
  );
}
