/**
 * Real Device Store
 *
 * Manages the state of real peer-connected devices separately
 * from simulated devices. Converts real telemetry into the
 * standard Device interface so the dashboard renders them uniformly.
 */

import { create } from "zustand";
import type {
  ConnectionStatus,
  RealDeviceInfo,
  RealDeviceTelemetry,
  Device,
  DeviceMetrics,
  MetricSnapshot,
} from "@/lib/types";
import { METRIC_HISTORY_LENGTH } from "@/lib/constants";

interface RealDeviceState {
  // Connection
  connectionStatus: ConnectionStatus;
  hostPeerId: string | null;

  // Connected devices
  realDevices: Record<string, RealDeviceInfo>;
  realDeviceIds: string[];

  // Converted devices (for dashboard rendering)
  dashboardDevices: Record<string, Device>;
  metricsHistory: Record<string, MetricSnapshot[]>;

  // Modal
  isConnectModalOpen: boolean;

  // Actions
  setConnectionStatus: (status: ConnectionStatus) => void;
  setHostPeerId: (id: string | null) => void;
  addDevice: (device: RealDeviceInfo) => void;
  removeDevice: (peerId: string) => void;
  updateTelemetry: (peerId: string, telemetry: RealDeviceTelemetry) => void;
  openConnectModal: () => void;
  closeConnectModal: () => void;
  clear: () => void;
}

/**
 * Convert real device telemetry to the standard DeviceMetrics format
 * so that existing dashboard components can render it.
 */
function telemetryToMetrics(t: RealDeviceTelemetry): DeviceMetrics {
  return {
    // Map battery to "cpu" for the dashboard display
    // (battery is the most prominent single metric for a phone)
    cpu: t.battery ?? 0,
    // Map device memory usage estimate
    memory: t.deviceMemory ? Math.min(100, (t.deviceMemory / 16) * 100) : 0,
    // Use a placeholder for disk (not available via Web API)
    disk: 0,
    // Network latency from Network Information API
    networkLatency: t.networkRtt ?? 0,
    // Network downlink speed
    networkIn: t.networkDownlink ?? 0,
    networkOut: 0,
    // No temperature API available in browsers
    temperature: 0,
    // This is a live connection, uptime = time since connected
    uptime: 0,
  };
}

/**
 * Convert a RealDeviceInfo + telemetry into a standard Device object.
 */
function toDevice(info: RealDeviceInfo): Device {
  const metrics = info.lastTelemetry
    ? telemetryToMetrics(info.lastTelemetry)
    : {
        cpu: 0,
        memory: 0,
        disk: 0,
        networkLatency: 0,
        networkIn: 0,
        networkOut: 0,
        temperature: 0,
        uptime: 0,
      };

  return {
    id: `real-${info.peerId}`,
    name: `📱 ${info.name}`,
    type: "iot-sensor",
    status: "online",
    region: "Local Network",
    group: "Real Devices",
    ip: "peer-to-peer",
    os: info.lastTelemetry?.platform ?? "Unknown",
    metrics,
    lastHeartbeat: info.lastTelemetry?.timestamp ?? info.connectedAt,
    tags: ["real-device", "connected"],
  };
}

export const useRealDeviceStore = create<RealDeviceState>((set, get) => ({
  connectionStatus: "idle",
  hostPeerId: null,
  realDevices: {},
  realDeviceIds: [],
  dashboardDevices: {},
  metricsHistory: {},
  isConnectModalOpen: false,

  setConnectionStatus: (status) => set({ connectionStatus: status }),

  setHostPeerId: (id) => set({ hostPeerId: id }),

  addDevice: (device) =>
    set((state) => {
      const newDevices = { ...state.realDevices, [device.peerId]: device };
      const ids = Object.keys(newDevices);
      const dashDevice = toDevice(device);
      return {
        realDevices: newDevices,
        realDeviceIds: ids,
        dashboardDevices: {
          ...state.dashboardDevices,
          [dashDevice.id]: dashDevice,
        },
      };
    }),

  removeDevice: (peerId) =>
    set((state) => {
      const newDevices = { ...state.realDevices };
      delete newDevices[peerId];
      const ids = Object.keys(newDevices);
      const newDashDevices = { ...state.dashboardDevices };
      delete newDashDevices[`real-${peerId}`];
      const newHistory = { ...state.metricsHistory };
      delete newHistory[`real-${peerId}`];
      return {
        realDevices: newDevices,
        realDeviceIds: ids,
        dashboardDevices: newDashDevices,
        metricsHistory: newHistory,
      };
    }),

  updateTelemetry: (peerId, telemetry) =>
    set((state) => {
      const device = state.realDevices[peerId];
      if (!device) return state;

      const updated: RealDeviceInfo = {
        ...device,
        lastTelemetry: telemetry,
      };

      const dashDevice = toDevice(updated);
      const deviceId = dashDevice.id;

      // Update metrics history
      const history = state.metricsHistory[deviceId]
        ? [...state.metricsHistory[deviceId]]
        : [];
      const metrics = telemetryToMetrics(telemetry);
      history.push({
        timestamp: telemetry.timestamp,
        cpu: metrics.cpu,
        memory: metrics.memory,
        disk: metrics.disk,
        networkLatency: metrics.networkLatency,
        networkIn: metrics.networkIn,
        networkOut: metrics.networkOut,
        temperature: metrics.temperature,
      });
      if (history.length > METRIC_HISTORY_LENGTH) {
        history.splice(0, history.length - METRIC_HISTORY_LENGTH);
      }

      return {
        realDevices: { ...state.realDevices, [peerId]: updated },
        dashboardDevices: {
          ...state.dashboardDevices,
          [deviceId]: dashDevice,
        },
        metricsHistory: { ...state.metricsHistory, [deviceId]: history },
      };
    }),

  openConnectModal: () => set({ isConnectModalOpen: true }),
  closeConnectModal: () => set({ isConnectModalOpen: false }),

  clear: () =>
    set({
      connectionStatus: "idle",
      hostPeerId: null,
      realDevices: {},
      realDeviceIds: [],
      dashboardDevices: {},
      metricsHistory: {},
    }),
}));
