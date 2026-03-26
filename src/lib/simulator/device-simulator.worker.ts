/**
 * Device Simulator Web Worker
 *
 * Runs in a separate thread to generate realistic device metrics
 * without blocking the main UI thread. Supports configurable device
 * counts, update frequencies, and anomaly rates.
 */

// We can't use path aliases in workers, so types are inlined
// This worker communicates via structured messages

interface DeviceMetrics {
  cpu: number;
  memory: number;
  disk: number;
  networkLatency: number;
  networkIn: number;
  networkOut: number;
  temperature: number;
  uptime: number;
}

interface Device {
  id: string;
  name: string;
  type: string;
  status: string;
  region: string;
  group: string;
  ip: string;
  os: string;
  metrics: DeviceMetrics;
  lastHeartbeat: number;
  tags: string[];
}

interface DeviceUpdate {
  id: string;
  status?: string;
  metrics?: Partial<DeviceMetrics>;
  lastHeartbeat?: number;
}

interface SimConfig {
  deviceCount: number;
  updateFrequencyMs: number;
  anomalyProbability: number;
  offlineProbability: number;
  batchSize: number;
}

// ─── RNG ────────────────────────────────────────────────────────────────────

function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(Date.now());

function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}

function pickMultiple<T>(arr: T[], count: number): T[] {
  const shuffled = [...arr].sort(() => rand() - 0.5);
  return shuffled.slice(0, count);
}

// ─── Constants ──────────────────────────────────────────────────────────────

const REGIONS = [
  "us-east-1",
  "us-west-2",
  "eu-west-1",
  "eu-central-1",
  "ap-southeast-1",
  "ap-northeast-1",
  "sa-east-1",
  "af-south-1",
];
const GROUPS = [
  "production",
  "staging",
  "development",
  "edge-network",
  "retail-fleet",
  "iot-cluster",
  "monitoring",
];
const OS_OPTIONS = [
  "Ubuntu 22.04",
  "Debian 12",
  "CentOS 9",
  "Alpine 3.18",
  "Windows Server 2022",
  "RHEL 9",
];
const DEVICE_TYPES = [
  "server",
  "pos-terminal",
  "iot-sensor",
  "kiosk",
  "gateway",
];
const NAME_PREFIXES: Record<string, string[]> = {
  server: ["srv", "web", "api", "db", "cache", "worker"],
  "pos-terminal": ["pos", "terminal", "register", "checkout"],
  "iot-sensor": ["sensor", "probe", "monitor", "beacon"],
  kiosk: ["kiosk", "display", "panel", "station"],
  gateway: ["gw", "edge", "router", "hub"],
};
const TAGS = [
  "critical",
  "monitored",
  "auto-scale",
  "backup-enabled",
  "hardened",
  "legacy",
  "gpu-enabled",
  "high-memory",
  "ssd-storage",
  "docker",
];

// ─── State ──────────────────────────────────────────────────────────────────

let devices: Device[] = [];
let intervalId: ReturnType<typeof setInterval> | null = null;
let config: SimConfig = {
  deviceCount: 500,
  updateFrequencyMs: 1000,
  anomalyProbability: 0.02,
  offlineProbability: 0.005,
  batchSize: 100,
};
let totalUpdates = 0;
let messagesLastSecond = 0;
let messagesThisSecond = 0;
let statsIntervalId: ReturnType<typeof setInterval> | null = null;

// ─── Device Generation ──────────────────────────────────────────────────────

function generateIP(): string {
  return `10.${Math.floor(rand() * 256)}.${Math.floor(rand() * 256)}.${Math.floor(rand() * 254) + 1}`;
}

function generateDevice(index: number): Device {
  const type = pick(DEVICE_TYPES);
  const prefix = pick(NAME_PREFIXES[type] || ["dev"]);
  const region = pick(REGIONS);
  return {
    id: `dev-${String(index).padStart(5, "0")}`,
    name: `${prefix}-${region.split("-")[0]}-${String(index).padStart(4, "0")}`,
    type,
    status: rand() < 0.92 ? "online" : rand() < 0.97 ? "degraded" : "offline",
    region,
    group: pick(GROUPS),
    ip: generateIP(),
    os: pick(OS_OPTIONS),
    metrics: {
      cpu: 15 + rand() * 40,
      memory: 30 + rand() * 35,
      disk: 20 + rand() * 50,
      networkLatency: 5 + rand() * 80,
      networkIn: rand() * 100,
      networkOut: rand() * 50,
      temperature: 35 + rand() * 25,
      uptime: Math.floor(rand() * 30 * 86400),
    },
    lastHeartbeat: Date.now() - Math.floor(rand() * 5000),
    tags: pickMultiple(TAGS, 1 + Math.floor(rand() * 3)),
  };
}

// ─── Metric Updates ─────────────────────────────────────────────────────────

function gaussianRandom(): number {
  const u1 = rand();
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1 || 0.001)) * Math.cos(2 * Math.PI * u2);
}

function walk(
  current: number,
  mean: number,
  vol: number,
  rev: number,
  min: number,
  max: number,
): number {
  const reversion = (mean - current) * rev;
  const noise = gaussianRandom() * vol;
  return Math.min(max, Math.max(min, current + reversion + noise));
}

function generateUpdate(device: Device): DeviceUpdate {
  const isAnomaly = rand() < config.anomalyProbability;
  const goOffline = rand() < config.offlineProbability;
  const comeOnline = device.status === "offline" && rand() < 0.1;

  let newStatus: string | undefined;
  if (goOffline && device.status === "online") newStatus = "offline";
  else if (comeOnline) newStatus = "online";
  else if (device.status === "online" && isAnomaly) newStatus = "degraded";
  else if (device.status === "degraded" && rand() < 0.15) newStatus = "online";

  if (newStatus === "offline" || (device.status === "offline" && !comeOnline)) {
    return { id: device.id, status: newStatus || device.status };
  }

  const vol = isAnomaly ? 8 : 2;
  const cpuMean = isAnomaly ? 85 + rand() * 15 : 35;
  const memMean = isAnomaly ? 80 + rand() * 15 : 50;

  return {
    id: device.id,
    status: newStatus,
    metrics: {
      cpu: walk(device.metrics.cpu, cpuMean, vol, 0.1, 0, 100),
      memory: walk(device.metrics.memory, memMean, vol * 0.5, 0.05, 0, 100),
      disk: walk(device.metrics.disk, device.metrics.disk, 0.1, 0.01, 0, 100),
      networkLatency: walk(
        device.metrics.networkLatency,
        isAnomaly ? 300 : 40,
        isAnomaly ? 50 : 10,
        0.15,
        1,
        1000,
      ),
      networkIn: walk(device.metrics.networkIn, 50, 5, 0.1, 0, 1000),
      networkOut: walk(device.metrics.networkOut, 25, 3, 0.1, 0, 500),
      temperature: walk(
        device.metrics.temperature,
        isAnomaly ? 80 : 45,
        isAnomaly ? 5 : 1,
        0.1,
        20,
        100,
      ),
      uptime:
        device.metrics.uptime + Math.floor(config.updateFrequencyMs / 1000),
    },
    lastHeartbeat: Date.now(),
  };
}

function applyUpdate(device: Device, update: DeviceUpdate): void {
  if (update.status) device.status = update.status;
  if (update.metrics) {
    Object.assign(device.metrics, update.metrics);
  }
  if (update.lastHeartbeat) device.lastHeartbeat = update.lastHeartbeat;
}

// ─── Simulation Loop ────────────────────────────────────────────────────────

function tick(): void {
  const batchSize = Math.min(config.batchSize, devices.length);
  const updates: DeviceUpdate[] = [];

  // Select random subset for this tick
  const indices = new Set<number>();
  while (indices.size < batchSize) {
    indices.add(Math.floor(rand() * devices.length));
  }

  for (const idx of indices) {
    const device = devices[idx];
    const update = generateUpdate(device);
    applyUpdate(device, update);
    updates.push(update);
  }

  totalUpdates += updates.length;
  messagesThisSecond += updates.length;

  // Post update batch to main thread
  self.postMessage({
    type: "update",
    payload: { updates, timestamp: Date.now() },
  });
}

function startSimulation(): void {
  if (intervalId) clearInterval(intervalId);
  intervalId = setInterval(tick, config.updateFrequencyMs);

  // Stats reporting
  if (statsIntervalId) clearInterval(statsIntervalId);
  statsIntervalId = setInterval(() => {
    messagesLastSecond = messagesThisSecond;
    messagesThisSecond = 0;
    const online = devices.filter((d) => d.status === "online").length;
    const offline = devices.filter((d) => d.status === "offline").length;
    self.postMessage({
      type: "stats",
      payload: {
        messagesPerSecond: messagesLastSecond,
        totalUpdates,
        activeDevices: online,
        offlineDevices: offline,
      },
    });
  }, 1000);
}

function stopSimulation(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
  if (statsIntervalId) {
    clearInterval(statsIntervalId);
    statsIntervalId = null;
  }
}

function initDevices(count: number): void {
  devices = [];
  for (let i = 0; i < count; i++) {
    devices.push(generateDevice(i));
  }
  totalUpdates = 0;
  messagesThisSecond = 0;
  messagesLastSecond = 0;

  self.postMessage({
    type: "init",
    payload: { devices: JSON.parse(JSON.stringify(devices)) },
  });
}

// ─── Message Handler ────────────────────────────────────────────────────────

self.onmessage = (event: MessageEvent) => {
  const { type, payload } = event.data;

  switch (type) {
    case "start": {
      const newConfig = payload as Partial<SimConfig>;
      config = { ...config, ...newConfig };
      initDevices(config.deviceCount);
      startSimulation();
      break;
    }
    case "stop": {
      stopSimulation();
      break;
    }
    case "config": {
      const updates = payload as Partial<SimConfig>;
      const needsRestart =
        updates.deviceCount !== undefined &&
        updates.deviceCount !== config.deviceCount;
      config = { ...config, ...updates };
      if (needsRestart) {
        stopSimulation();
        initDevices(config.deviceCount);
        startSimulation();
      } else if (updates.updateFrequencyMs !== undefined && intervalId) {
        // Restart with new frequency
        stopSimulation();
        startSimulation();
      }
      break;
    }
    case "action": {
      // Simulate device action
      const { deviceId, action } = payload as {
        deviceId: string;
        action: string;
      };
      const device = devices.find((d) => d.id === deviceId);
      if (device) {
        switch (action) {
          case "restart":
            device.status = "online";
            device.metrics.cpu = 5 + rand() * 15;
            device.metrics.memory = 20 + rand() * 15;
            device.metrics.uptime = 0;
            break;
          case "shutdown":
            device.status = "offline";
            break;
        }
        self.postMessage({
          type: "action_result",
          payload: {
            deviceId,
            action,
            success: true,
            message: `${action} completed on ${device.name}`,
            timestamp: Date.now(),
          },
        });
      }
      break;
    }
  }
};

// Let main thread know worker is ready
self.postMessage({ type: "ready" });
