"use client";

import React from "react";
import {
  Play,
  Square,
  Settings2,
  Bell,
  Sun,
  Moon,
  Gauge,
  Radio,
  Smartphone,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn, formatCompact } from "@/lib/utils";
import { useSimulationStore } from "@/lib/store/simulation-store";
import { useAlertStore } from "@/lib/store/alert-store";
import { useRealDeviceStore } from "@/lib/store/real-device-store";

interface HeaderProps {
  onStart: () => void;
  onStop: () => void;
  onOpenSettings: () => void;
}

export function Header({ onStart, onStop, onOpenSettings }: HeaderProps) {
  const isRunning = useSimulationStore((s) => s.isRunning);
  const isConnected = useSimulationStore((s) => s.isConnected);
  const simulatorStats = useSimulationStore((s) => s.simulatorStats);
  const backpressureStats = useSimulationStore((s) => s.backpressureStats);
  const config = useSimulationStore((s) => s.config);
  const unacknowledgedCount = useAlertStore((s) => s.unacknowledgedCount);
  const toggleAlertPanel = useAlertStore((s) => s.togglePanel);
  const { theme, setTheme } = useTheme();

  const pressurePercent = Math.round(backpressureStats.pressure * 100);

  return (
    <header className="h-14 border-b border-border bg-surface-0 flex items-center justify-between px-4 flex-shrink-0">
      {/* Left: Status & Controls */}
      <div className="flex items-center gap-3">
        {/* Start/Stop */}
        <div className="flex items-center gap-1.5">
          {!isRunning ? (
            <button
              onClick={onStart}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium transition-colors"
            >
              <Play size={13} />
              Start
            </button>
          ) : (
            <button
              onClick={onStop}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-severity-critical/90 hover:bg-severity-critical text-white text-xs font-medium transition-colors"
            >
              <Square size={13} />
              Stop
            </button>
          )}
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-1.5 text-xs text-text-secondary">
          <div
            className={cn(
              "w-2 h-2 rounded-full",
              isConnected
                ? "bg-status-online animate-pulse-dot"
                : "bg-status-offline",
            )}
          />
          <span>{isConnected ? "Connected" : "Disconnected"}</span>
        </div>

        {/* Separator */}
        <div className="w-px h-5 bg-border" />

        {/* Stats */}
        {isRunning && (
          <div className="flex items-center gap-4 text-2xs text-text-tertiary">
            <div className="flex items-center gap-1" title="Devices">
              <Radio size={11} />
              <span>{formatCompact(config.deviceCount)} devices</span>
            </div>
            <div
              className="flex items-center gap-1"
              title="Messages per second"
            >
              <Gauge size={11} />
              <span>{formatCompact(simulatorStats.messagesPerSecond)}/s</span>
            </div>
            <div
              className={cn(
                "flex items-center gap-1",
                pressurePercent > 80
                  ? "text-severity-critical"
                  : pressurePercent > 50
                    ? "text-severity-warning"
                    : "text-text-tertiary",
              )}
              title={`Buffer pressure: ${pressurePercent}% | Dropped: ${formatCompact(backpressureStats.droppedMessages)}`}
            >
              <div className="w-16 h-1.5 bg-surface-3 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    pressurePercent > 80
                      ? "bg-severity-critical"
                      : pressurePercent > 50
                        ? "bg-severity-warning"
                        : "bg-brand-500",
                  )}
                  style={{ width: `${Math.min(100, pressurePercent)}%` }}
                />
              </div>
              <span>{pressurePercent}%</span>
            </div>
          </div>
        )}
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5">
        <ConnectDeviceButton />
        <button
          onClick={toggleAlertPanel}
          className="relative p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          title="Alerts"
        >
          <Bell size={16} />
          {unacknowledgedCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-severity-critical" />
          )}
        </button>
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          title="Settings"
        >
          <Settings2 size={16} />
        </button>
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          title="Toggle theme"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}

function ConnectDeviceButton() {
  const openConnectModal = useRealDeviceStore((s) => s.openConnectModal);
  const connectionStatus = useRealDeviceStore((s) => s.connectionStatus);
  const realDeviceIds = useRealDeviceStore((s) => s.realDeviceIds);
  const connectedCount = realDeviceIds.length;

  return (
    <button
      onClick={openConnectModal}
      className={cn(
        "relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors",
        connectedCount > 0
          ? "bg-status-online/10 text-status-online hover:bg-status-online/20"
          : "text-text-secondary hover:text-text-primary hover:bg-surface-2",
      )}
      title="Connect real device"
    >
      <Smartphone size={14} />
      {connectedCount > 0 ? (
        <span>
          {connectedCount} device{connectedCount !== 1 ? "s" : ""}
        </span>
      ) : (
        <span className="hidden sm:inline">Connect</span>
      )}
      {connectionStatus === "waiting" && (
        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
      )}
    </button>
  );
}
