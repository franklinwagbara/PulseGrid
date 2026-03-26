"use client";

import React, { useState } from "react";
import {
  Sliders,
  Radio,
  Timer,
  Zap,
  Activity,
  Gauge,
  Shield,
  Database,
  Cpu,
} from "lucide-react";
import { cn, formatCompact } from "@/lib/utils";
import { useSimulationStore } from "@/lib/store/simulation-store";
import type { SimulationConfig } from "@/lib/types";

const devicePresets = [
  { label: "10", value: 10 },
  { label: "100", value: 100 },
  { label: "500", value: 500 },
  { label: "1K", value: 1000 },
  { label: "5K", value: 5000 },
  { label: "10K", value: 10000 },
];

const frequencyPresets = [
  { label: "250ms", value: 250 },
  { label: "500ms", value: 500 },
  { label: "1s", value: 1000 },
  { label: "2s", value: 2000 },
  { label: "5s", value: 5000 },
];

interface SettingsViewProps {
  onApply: (config: Partial<SimulationConfig>) => void;
}

export function SettingsView({ onApply }: SettingsViewProps) {
  const config = useSimulationStore((s) => s.config);
  const backpressureStats = useSimulationStore((s) => s.backpressureStats);
  const simulatorStats = useSimulationStore((s) => s.simulatorStats);
  const isRunning = useSimulationStore((s) => s.isRunning);

  const [localConfig, setLocalConfig] = useState<SimulationConfig>(config);

  const handleApply = () => {
    onApply(localConfig);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Settings</h1>
        <p className="text-xs text-text-tertiary mt-0.5">
          Configure simulation parameters and view performance metrics
        </p>
      </div>

      {/* Simulation Config */}
      <div className="bg-surface-1 border border-border rounded-xl p-5 space-y-5">
        <div className="flex items-center gap-2">
          <Sliders size={16} className="text-brand-500" />
          <h2 className="text-sm font-semibold text-text-primary">
            Simulation Configuration
          </h2>
        </div>

        {/* Device Count */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
            <Radio size={12} />
            Device Count
            <span className="ml-auto font-mono text-brand-500">
              {formatCompact(localConfig.deviceCount)}
            </span>
          </label>
          <div className="flex gap-1.5 mb-2">
            {devicePresets.map(({ label, value }) => (
              <button
                key={value}
                onClick={() =>
                  setLocalConfig((c) => ({ ...c, deviceCount: value }))
                }
                className={cn(
                  "flex-1 py-2 rounded-lg text-xs font-medium transition-colors",
                  localConfig.deviceCount === value
                    ? "bg-brand-600 text-white"
                    : "bg-surface-2 text-text-secondary hover:bg-surface-3",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="range"
            min={10}
            max={10000}
            step={10}
            value={localConfig.deviceCount}
            onChange={(e) =>
              setLocalConfig((c) => ({
                ...c,
                deviceCount: Number(e.target.value),
              }))
            }
            className="w-full"
          />
        </div>

        {/* Update Frequency */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
            <Timer size={12} />
            Update Frequency
            <span className="ml-auto font-mono text-brand-500">
              {localConfig.updateFrequencyMs}ms
            </span>
          </label>
          <div className="flex gap-1.5">
            {frequencyPresets.map(({ label, value }) => (
              <button
                key={value}
                onClick={() =>
                  setLocalConfig((c) => ({ ...c, updateFrequencyMs: value }))
                }
                className={cn(
                  "flex-1 py-2 rounded-lg text-xs font-medium transition-colors",
                  localConfig.updateFrequencyMs === value
                    ? "bg-brand-600 text-white"
                    : "bg-surface-2 text-text-secondary hover:bg-surface-3",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Rates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
              <Zap size={12} />
              Anomaly Probability
              <span className="ml-auto font-mono text-brand-500">
                {(localConfig.anomalyProbability * 100).toFixed(1)}%
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={0.2}
              step={0.005}
              value={localConfig.anomalyProbability}
              onChange={(e) =>
                setLocalConfig((c) => ({
                  ...c,
                  anomalyProbability: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
              <Activity size={12} />
              Offline Probability
              <span className="ml-auto font-mono text-brand-500">
                {(localConfig.offlineProbability * 100).toFixed(2)}%
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={0.05}
              step={0.001}
              value={localConfig.offlineProbability}
              onChange={(e) =>
                setLocalConfig((c) => ({
                  ...c,
                  offlineProbability: Number(e.target.value),
                }))
              }
              className="w-full"
            />
          </div>
        </div>

        {/* Batch Size */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
            <Gauge size={12} />
            Batch Size (updates per tick)
            <span className="ml-auto font-mono text-brand-500">
              {localConfig.batchSize}
            </span>
          </label>
          <input
            type="range"
            min={10}
            max={1000}
            step={10}
            value={localConfig.batchSize}
            onChange={(e) =>
              setLocalConfig((c) => ({
                ...c,
                batchSize: Number(e.target.value),
              }))
            }
            className="w-full"
          />
        </div>

        <button
          onClick={handleApply}
          className="w-full py-2 rounded-lg text-xs font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors"
        >
          {isRunning ? "Apply & Restart Simulation" : "Apply Settings"}
        </button>
      </div>

      {/* Performance Monitor */}
      <div className="bg-surface-1 border border-border rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu size={16} className="text-brand-500" />
          <h2 className="text-sm font-semibold text-text-primary">
            Performance Monitor
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <StatCard
            icon={<Gauge size={14} />}
            label="Messages/sec"
            value={simulatorStats.messagesPerSecond.toLocaleString()}
          />
          <StatCard
            icon={<Database size={14} />}
            label="Total Updates"
            value={simulatorStats.totalUpdates.toLocaleString()}
          />
          <StatCard
            icon={<Radio size={14} />}
            label="Active Devices"
            value={simulatorStats.activeDevices.toLocaleString()}
          />
          <StatCard
            icon={<Shield size={14} />}
            label="Buffer Pressure"
            value={`${Math.round(backpressureStats.pressure * 100)}%`}
            warning={backpressureStats.pressure > 0.5}
            critical={backpressureStats.pressure > 0.8}
          />
        </div>

        <div className="bg-surface-2 rounded-lg p-3 space-y-2">
          <h4 className="text-2xs font-medium text-text-tertiary uppercase tracking-wider">
            Backpressure Details
          </h4>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-text-tertiary">Buffer: </span>
              <span className="font-mono text-text-primary">
                {backpressureStats.bufferSize}/{backpressureStats.maxBufferSize}
              </span>
            </div>
            <div>
              <span className="text-text-tertiary">Dropped: </span>
              <span className="font-mono text-text-primary">
                {formatCompact(backpressureStats.droppedMessages)}
              </span>
            </div>
            <div>
              <span className="text-text-tertiary">Flush Rate: </span>
              <span className="font-mono text-text-primary">
                {Math.round(backpressureStats.flushRate)}/s
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Architecture Info */}
      <div className="bg-surface-1 border border-border rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-text-primary">
          Architecture
        </h2>
        <div className="space-y-2 text-xs text-text-secondary leading-relaxed">
          <p>
            <strong className="text-text-primary">Simulator:</strong> Web Worker
            generates device metrics in a separate thread, preventing UI
            blocking.
          </p>
          <p>
            <strong className="text-text-primary">Backpressure:</strong>{" "}
            EventBuffer collects updates and flushes at 100ms intervals. When
            buffer exceeds capacity, oldest messages are dropped.
          </p>
          <p>
            <strong className="text-text-primary">State:</strong> Zustand stores
            with selective subscriptions ensure only affected components
            re-render.
          </p>
          <p>
            <strong className="text-text-primary">Rendering:</strong> TanStack
            Virtual provides windowed rendering for the device table, only
            rendering visible rows.
          </p>
          <p>
            <strong className="text-text-primary">Charts:</strong> Windowed data
            (last 60 points) with animation disabled for real-time performance.
          </p>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  warning,
  critical,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  warning?: boolean;
  critical?: boolean;
}) {
  return (
    <div className="bg-surface-2 rounded-lg p-3 flex items-center gap-3">
      <span
        className={cn(
          "text-text-tertiary",
          warning && "text-severity-warning",
          critical && "text-severity-critical",
        )}
      >
        {icon}
      </span>
      <div>
        <p className="text-2xs text-text-tertiary">{label}</p>
        <p
          className={cn(
            "text-sm font-semibold font-mono text-text-primary",
            warning && "text-severity-warning",
            critical && "text-severity-critical",
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
