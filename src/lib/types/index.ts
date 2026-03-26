// ─── Device Types ───────────────────────────────────────────────────────────

export type DeviceStatus = "online" | "offline" | "degraded" | "maintenance";

export type DeviceType =
  | "server"
  | "pos-terminal"
  | "iot-sensor"
  | "kiosk"
  | "gateway";

export interface DeviceMetrics {
  cpu: number; // 0-100 percentage
  memory: number; // 0-100 percentage
  disk: number; // 0-100 percentage
  networkLatency: number; // milliseconds
  networkIn: number; // Mbps
  networkOut: number; // Mbps
  temperature: number; // Celsius
  uptime: number; // seconds
}

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  region: string;
  group: string;
  ip: string;
  os: string;
  metrics: DeviceMetrics;
  lastHeartbeat: number; // timestamp
  tags: string[];
}

export interface DeviceUpdate {
  id: string;
  status?: DeviceStatus;
  metrics?: Partial<DeviceMetrics>;
  lastHeartbeat?: number;
}

export interface MetricSnapshot {
  timestamp: number;
  cpu: number;
  memory: number;
  disk: number;
  networkLatency: number;
  networkIn: number;
  networkOut: number;
  temperature: number;
}

// ─── Alert Types ────────────────────────────────────────────────────────────

export type AlertSeverity = "info" | "warning" | "critical";

export type AlertType =
  | "cpu_high"
  | "memory_high"
  | "disk_high"
  | "device_offline"
  | "latency_high"
  | "temperature_high"
  | "anomaly_detected";

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  value: number;
  threshold: number;
  timestamp: number;
  acknowledged: boolean;
}

// ─── Filter Types ───────────────────────────────────────────────────────────

export interface FilterPreset {
  id: string;
  name: string;
  filters: FilterState;
}

export interface FilterState {
  search: string;
  status: DeviceStatus | "all";
  cpuAbove: number | null;
  memoryAbove: number | null;
  region: string | null;
  group: string | null;
  type: DeviceType | null;
  sortBy: SortField;
  sortDirection: "asc" | "desc";
}

export type SortField =
  | "name"
  | "status"
  | "cpu"
  | "memory"
  | "disk"
  | "networkLatency"
  | "lastHeartbeat"
  | "region";

// ─── Simulation Types ───────────────────────────────────────────────────────

export interface SimulationConfig {
  deviceCount: number;
  updateFrequencyMs: number;
  anomalyProbability: number;
  offlineProbability: number;
  batchSize: number;
}

export interface SimulatorMessage {
  type: "init" | "update" | "config" | "stats";
  payload: unknown;
}

export interface SimulatorInitPayload {
  devices: Device[];
}

export interface SimulatorUpdatePayload {
  updates: DeviceUpdate[];
  timestamp: number;
}

export interface SimulatorStatsPayload {
  messagesPerSecond: number;
  totalUpdates: number;
  activeDevices: number;
  offlineDevices: number;
}

// ─── Backpressure Types ─────────────────────────────────────────────────────

export interface BackpressureStats {
  bufferSize: number;
  maxBufferSize: number;
  droppedMessages: number;
  processedMessages: number;
  flushRate: number;
  pressure: number; // 0-1 ratio
}

export interface BackpressureConfig {
  maxBufferSize: number;
  flushIntervalMs: number;
  dropStrategy: "oldest" | "newest";
}

// ─── Action Types ───────────────────────────────────────────────────────────

export type DeviceAction =
  | "restart"
  | "shutdown"
  | "send_command"
  | "run_diagnostic"
  | "update_firmware"
  | "clear_cache";

export interface ActionResult {
  deviceId: string;
  action: DeviceAction;
  success: boolean;
  message: string;
  timestamp: number;
}

// ─── Aggregation Types ──────────────────────────────────────────────────────

export interface AggregatedMetrics {
  avgCpu: number;
  avgMemory: number;
  avgDisk: number;
  avgLatency: number;
  p95Cpu: number;
  p95Memory: number;
  p95Latency: number;
  totalOnline: number;
  totalOffline: number;
  totalDegraded: number;
  totalDevices: number;
  criticalAlerts: number;
}

// ─── Time Travel Types ──────────────────────────────────────────────────────

export interface TimelineEntry {
  timestamp: number;
  deviceSnapshots: Map<string, Device>;
}

// ─── Real Device Connection Types ───────────────────────────────────────────

export type ConnectionStatus =
  | "idle"
  | "waiting"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

export interface RealDeviceTelemetry {
  battery: number | null; // 0-100 percentage or null if unavailable
  charging: boolean | null;
  networkType: string | null; // 'wifi' | '4g' | '3g' | 'ethernet' | etc.
  networkDownlink: number | null; // Mbps
  networkRtt: number | null; // ms
  deviceMemory: number | null; // GB (approximate)
  hardwareConcurrency: number | null; // CPU core count
  screenWidth: number;
  screenHeight: number;
  platform: string;
  userAgent: string;
  language: string;
  online: boolean;
  timestamp: number;
}

export interface RealDeviceInfo {
  peerId: string;
  name: string;
  connectedAt: number;
  lastTelemetry: RealDeviceTelemetry | null;
}

export interface PeerMessage {
  type: "telemetry" | "info" | "ping" | "pong" | "disconnect";
  payload: unknown;
}

export interface PeerInfoPayload {
  name: string;
  platform: string;
  userAgent: string;
}

export interface PeerTelemetryPayload extends RealDeviceTelemetry {}
