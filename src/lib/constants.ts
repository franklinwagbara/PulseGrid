import type { DeviceType, SimulationConfig } from "@/lib/types";

// ─── Regions & Groups ───────────────────────────────────────────────────────

export const REGIONS = [
  "us-east-1",
  "us-west-2",
  "eu-west-1",
  "eu-central-1",
  "ap-southeast-1",
  "ap-northeast-1",
  "sa-east-1",
  "af-south-1",
] as const;

export const GROUPS = [
  "production",
  "staging",
  "development",
  "edge-network",
  "retail-fleet",
  "iot-cluster",
  "monitoring",
] as const;

export const OS_OPTIONS = [
  "Ubuntu 22.04",
  "Debian 12",
  "CentOS 9",
  "Alpine 3.18",
  "Windows Server 2022",
  "RHEL 9",
] as const;

export const DEVICE_TYPES: DeviceType[] = [
  "server",
  "pos-terminal",
  "iot-sensor",
  "kiosk",
  "gateway",
];

export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  server: "Server",
  "pos-terminal": "POS Terminal",
  "iot-sensor": "IoT Sensor",
  kiosk: "Kiosk",
  gateway: "Gateway",
};

// ─── Name Prefixes ──────────────────────────────────────────────────────────

export const NAME_PREFIXES: Record<DeviceType, string[]> = {
  server: ["srv", "web", "api", "db", "cache", "worker", "proxy"],
  "pos-terminal": ["pos", "terminal", "register", "checkout"],
  "iot-sensor": ["sensor", "probe", "monitor", "beacon"],
  kiosk: ["kiosk", "display", "panel", "station"],
  gateway: ["gw", "edge", "router", "hub"],
};

// ─── Simulation Defaults ────────────────────────────────────────────────────

export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  deviceCount: 500,
  updateFrequencyMs: 1000,
  anomalyProbability: 0.02,
  offlineProbability: 0.005,
  batchSize: 100,
};

// ─── Alert Thresholds ───────────────────────────────────────────────────────

export const ALERT_THRESHOLDS = {
  cpu: { warning: 80, critical: 90 },
  memory: { warning: 85, critical: 95 },
  disk: { warning: 85, critical: 95 },
  networkLatency: { warning: 200, critical: 500 },
  temperature: { warning: 75, critical: 85 },
  offlineSeconds: 5,
} as const;

// ─── Backpressure Defaults ──────────────────────────────────────────────────

export const DEFAULT_BACKPRESSURE_CONFIG = {
  maxBufferSize: 5000,
  flushIntervalMs: 100,
  dropStrategy: "oldest" as const,
};

// ─── Metric History ─────────────────────────────────────────────────────────

export const METRIC_HISTORY_LENGTH = 60; // Keep last 60 data points
export const METRIC_HISTORY_INTERVAL_MS = 1000;

// ─── Time Travel ────────────────────────────────────────────────────────────

export const TIME_TRAVEL_BUFFER_SECONDS = 30;
export const TIME_TRAVEL_SNAPSHOT_INTERVAL_MS = 1000;

// ─── UI Constants ───────────────────────────────────────────────────────────

export const TABLE_ROW_HEIGHT = 48;
export const TABLE_OVERSCAN = 10;
export const SPARKLINE_POINTS = 20;
export const TOAST_DURATION_MS = 5000;
export const MAX_VISIBLE_ALERTS = 100;
