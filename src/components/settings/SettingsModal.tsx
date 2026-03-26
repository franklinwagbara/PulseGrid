"use client";

import React, { useState } from "react";
import { X, Sliders, Gauge, Radio, Timer, Activity, Zap } from "lucide-react";
import { cn, formatCompact } from "@/lib/utils";
import { useSimulationStore } from "@/lib/store/simulation-store";
import type { SimulationConfig } from "@/lib/types";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (config: Partial<SimulationConfig>) => void;
}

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

export function SettingsModal({
  isOpen,
  onClose,
  onApply,
}: SettingsModalProps) {
  const config = useSimulationStore((s) => s.config);
  const backpressureStats = useSimulationStore((s) => s.backpressureStats);
  const simulatorStats = useSimulationStore((s) => s.simulatorStats);

  const [localConfig, setLocalConfig] = useState<SimulationConfig>(config);

  if (!isOpen) return null;

  const handleApply = () => {
    onApply(localConfig);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-surface-0 border border-border rounded-2xl shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Sliders size={16} className="text-brand-500" />
            <h2 className="text-sm font-semibold text-text-primary">
              Simulation Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-6">
          {/* Device Count */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
              <Radio size={12} />
              Device Count
              <span className="ml-auto font-mono text-brand-500">
                {formatCompact(localConfig.deviceCount)}
              </span>
            </label>
            <div className="flex gap-1.5">
              {devicePresets.map(({ label, value }) => (
                <button
                  key={value}
                  onClick={() =>
                    setLocalConfig((c) => ({ ...c, deviceCount: value }))
                  }
                  className={cn(
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors",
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
              className="w-full mt-2 accent-brand-600"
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
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors",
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

          {/* Anomaly & Offline Probability */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
                <Zap size={12} />
                Anomaly Rate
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
                className="w-full accent-brand-600"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
                <Activity size={12} />
                Offline Rate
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
                className="w-full accent-brand-600"
              />
            </div>
          </div>

          {/* Batch Size */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-text-secondary mb-2">
              <Gauge size={12} />
              Batch Size (per tick)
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
              className="w-full accent-brand-600"
            />
          </div>

          {/* Live Stats */}
          <div className="bg-surface-1 border border-border rounded-xl p-3">
            <h4 className="text-2xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">
              Live Performance Stats
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Stat
                label="Messages/sec"
                value={formatCompact(simulatorStats.messagesPerSecond)}
              />
              <Stat
                label="Total Updates"
                value={formatCompact(simulatorStats.totalUpdates)}
              />
              <Stat
                label="Buffer Size"
                value={`${backpressureStats.bufferSize}/${backpressureStats.maxBufferSize}`}
              />
              <Stat
                label="Dropped"
                value={formatCompact(backpressureStats.droppedMessages)}
              />
              <Stat
                label="Pressure"
                value={`${Math.round(backpressureStats.pressure * 100)}%`}
              />
              <Stat
                label="Flush Rate"
                value={`${Math.round(backpressureStats.flushRate)}/s`}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-border">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-1.5 rounded-lg text-xs font-medium bg-brand-600 hover:bg-brand-700 text-white transition-colors"
          >
            Apply & Restart
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-tertiary">{label}</span>
      <span className="font-mono text-text-primary">{value}</span>
    </div>
  );
}
