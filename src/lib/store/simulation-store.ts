/**
 * Simulation Store
 *
 * Controls simulation parameters and tracks connection/performance stats.
 */

import { create } from "zustand";
import type {
  SimulationConfig,
  BackpressureStats,
  SimulatorStatsPayload,
} from "@/lib/types";
import {
  DEFAULT_SIMULATION_CONFIG,
  DEFAULT_BACKPRESSURE_CONFIG,
} from "@/lib/constants";

interface SimulationState {
  isRunning: boolean;
  isConnected: boolean;
  config: SimulationConfig;
  backpressureStats: BackpressureStats;
  simulatorStats: SimulatorStatsPayload;

  // Actions
  setRunning: (running: boolean) => void;
  setConnected: (connected: boolean) => void;
  updateConfig: (config: Partial<SimulationConfig>) => void;
  setBackpressureStats: (stats: BackpressureStats) => void;
  setSimulatorStats: (stats: SimulatorStatsPayload) => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  isRunning: false,
  isConnected: false,
  config: DEFAULT_SIMULATION_CONFIG,
  backpressureStats: {
    bufferSize: 0,
    maxBufferSize: DEFAULT_BACKPRESSURE_CONFIG.maxBufferSize,
    droppedMessages: 0,
    processedMessages: 0,
    flushRate: 0,
    pressure: 0,
  },
  simulatorStats: {
    messagesPerSecond: 0,
    totalUpdates: 0,
    activeDevices: 0,
    offlineDevices: 0,
  },

  setRunning: (isRunning) => set({ isRunning }),
  setConnected: (isConnected) => set({ isConnected }),
  updateConfig: (config) =>
    set((state) => ({
      config: { ...state.config, ...config },
    })),
  setBackpressureStats: (backpressureStats) => set({ backpressureStats }),
  setSimulatorStats: (simulatorStats) => set({ simulatorStats }),
}));
