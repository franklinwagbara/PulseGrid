/**
 * Device Store
 *
 * Central store for all device data. Optimized for:
 * - Fast lookup by ID (Map-based)
 * - Batch updates (reduces re-renders)
 * - Metric history tracking (windowed)
 * - Aggregated metrics computation
 */

import { create } from "zustand";
import type {
  Device,
  DeviceUpdate,
  MetricSnapshot,
  AggregatedMetrics,
} from "@/lib/types";
import { METRIC_HISTORY_LENGTH } from "@/lib/constants";
import { percentile } from "@/lib/utils";

interface DeviceState {
  // Devices stored as object for fast serialization, keyed by ID
  devices: Record<string, Device>;
  deviceIds: string[];
  metricsHistory: Record<string, MetricSnapshot[]>;
  aggregated: AggregatedMetrics;
  lastUpdateTime: number;
  totalDevices: number;

  // Actions
  initDevices: (devices: Device[]) => void;
  batchUpdate: (updates: DeviceUpdate[]) => void;
  getDevice: (id: string) => Device | undefined;
  getDeviceHistory: (id: string) => MetricSnapshot[];
  clear: () => void;
}

const emptyAggregated: AggregatedMetrics = {
  avgCpu: 0,
  avgMemory: 0,
  avgDisk: 0,
  avgLatency: 0,
  p95Cpu: 0,
  p95Memory: 0,
  p95Latency: 0,
  totalOnline: 0,
  totalOffline: 0,
  totalDegraded: 0,
  totalDevices: 0,
  criticalAlerts: 0,
};

function computeAggregatedMetrics(
  devices: Record<string, Device>,
): AggregatedMetrics {
  const deviceList = Object.values(devices);
  const count = deviceList.length;
  if (count === 0) return emptyAggregated;

  let totalCpu = 0;
  let totalMemory = 0;
  let totalDisk = 0;
  let totalLatency = 0;
  let online = 0;
  let offline = 0;
  let degraded = 0;

  const cpuValues: number[] = [];
  const memoryValues: number[] = [];
  const latencyValues: number[] = [];

  for (const device of deviceList) {
    totalCpu += device.metrics.cpu;
    totalMemory += device.metrics.memory;
    totalDisk += device.metrics.disk;
    totalLatency += device.metrics.networkLatency;

    cpuValues.push(device.metrics.cpu);
    memoryValues.push(device.metrics.memory);
    latencyValues.push(device.metrics.networkLatency);

    if (device.status === "online") online++;
    else if (device.status === "offline") offline++;
    else if (device.status === "degraded") degraded++;
  }

  cpuValues.sort((a, b) => a - b);
  memoryValues.sort((a, b) => a - b);
  latencyValues.sort((a, b) => a - b);

  return {
    avgCpu: totalCpu / count,
    avgMemory: totalMemory / count,
    avgDisk: totalDisk / count,
    avgLatency: totalLatency / count,
    p95Cpu: percentile(cpuValues, 95),
    p95Memory: percentile(memoryValues, 95),
    p95Latency: percentile(latencyValues, 95),
    totalOnline: online,
    totalOffline: offline,
    totalDegraded: degraded,
    totalDevices: count,
    criticalAlerts: 0,
  };
}

export const useDeviceStore = create<DeviceState>((set, get) => ({
  devices: {},
  deviceIds: [],
  metricsHistory: {},
  aggregated: emptyAggregated,
  lastUpdateTime: 0,
  totalDevices: 0,

  initDevices: (devices: Device[]) => {
    const deviceMap: Record<string, Device> = {};
    const ids: string[] = [];
    const history: Record<string, MetricSnapshot[]> = {};

    for (const device of devices) {
      deviceMap[device.id] = device;
      ids.push(device.id);
      history[device.id] = [
        {
          timestamp: Date.now(),
          cpu: device.metrics.cpu,
          memory: device.metrics.memory,
          disk: device.metrics.disk,
          networkLatency: device.metrics.networkLatency,
          networkIn: device.metrics.networkIn,
          networkOut: device.metrics.networkOut,
          temperature: device.metrics.temperature,
        },
      ];
    }

    set({
      devices: deviceMap,
      deviceIds: ids,
      metricsHistory: history,
      aggregated: computeAggregatedMetrics(deviceMap),
      lastUpdateTime: Date.now(),
      totalDevices: devices.length,
    });
  },

  batchUpdate: (updates: DeviceUpdate[]) => {
    const state = get();
    const newDevices = { ...state.devices };
    const newHistory = { ...state.metricsHistory };
    const now = Date.now();

    for (const update of updates) {
      const device = newDevices[update.id];
      if (!device) continue;

      // Create new device object (immutable update)
      const updated = { ...device };
      if (update.status) updated.status = update.status;
      if (update.lastHeartbeat) updated.lastHeartbeat = update.lastHeartbeat;
      if (update.metrics) {
        updated.metrics = { ...device.metrics, ...update.metrics };

        // Append to history (windowed)
        const history = newHistory[update.id] ? [...newHistory[update.id]] : [];
        history.push({
          timestamp: now,
          cpu: updated.metrics.cpu,
          memory: updated.metrics.memory,
          disk: updated.metrics.disk,
          networkLatency: updated.metrics.networkLatency,
          networkIn: updated.metrics.networkIn,
          networkOut: updated.metrics.networkOut,
          temperature: updated.metrics.temperature,
        });

        // Keep only last N entries
        if (history.length > METRIC_HISTORY_LENGTH) {
          history.splice(0, history.length - METRIC_HISTORY_LENGTH);
        }
        newHistory[update.id] = history;
      }

      newDevices[update.id] = updated;
    }

    set({
      devices: newDevices,
      metricsHistory: newHistory,
      aggregated: computeAggregatedMetrics(newDevices),
      lastUpdateTime: now,
    });
  },

  getDevice: (id: string) => get().devices[id],

  getDeviceHistory: (id: string) => get().metricsHistory[id] ?? [],

  clear: () => {
    set({
      devices: {},
      deviceIds: [],
      metricsHistory: {},
      aggregated: emptyAggregated,
      lastUpdateTime: 0,
      totalDevices: 0,
    });
  },
}));
