/**
 * Device Generator
 * Creates realistic device data with proper distributions
 */

import type {
  Device,
  DeviceMetrics,
  DeviceStatus,
  DeviceType,
  DeviceUpdate,
} from "@/lib/types";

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

const DEVICE_TYPES: DeviceType[] = [
  "server",
  "pos-terminal",
  "iot-sensor",
  "kiosk",
  "gateway",
];

const NAME_PREFIXES: Record<DeviceType, string[]> = {
  server: ["srv", "web", "api", "db", "cache", "worker", "proxy"],
  "pos-terminal": ["pos", "terminal", "register", "checkout"],
  "iot-sensor": ["sensor", "probe", "monitor", "beacon"],
  kiosk: ["kiosk", "display", "panel", "station"],
  gateway: ["gw", "edge", "router", "hub"],
};

const TAGS_POOL = [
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

// Seeded pseudo-random for reproducibility
function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(arr: readonly T[], rand: () => number): T {
  return arr[Math.floor(rand() * arr.length)];
}

function pickMultiple<T>(
  arr: readonly T[],
  count: number,
  rand: () => number,
): T[] {
  const shuffled = [...arr].sort(() => rand() - 0.5);
  return shuffled.slice(0, count);
}

function generateIP(rand: () => number): string {
  return `10.${Math.floor(rand() * 256)}.${Math.floor(rand() * 256)}.${Math.floor(rand() * 254) + 1}`;
}

/**
 * Generate realistic initial metrics for a device
 */
function generateInitialMetrics(rand: () => number): DeviceMetrics {
  return {
    cpu: 15 + rand() * 40, // 15-55% typical
    memory: 30 + rand() * 35, // 30-65% typical
    disk: 20 + rand() * 50, // 20-70% typical
    networkLatency: 5 + rand() * 80, // 5-85ms typical
    networkIn: rand() * 100, // 0-100 Mbps
    networkOut: rand() * 50, // 0-50 Mbps
    temperature: 35 + rand() * 25, // 35-60°C typical
    uptime: Math.floor(rand() * 30 * 86400), // 0-30 days
  };
}

/**
 * Generate N devices with realistic data
 */
export function generateDevices(count: number, seed = 42): Device[] {
  const rand = mulberry32(seed);
  const devices: Device[] = [];

  for (let i = 0; i < count; i++) {
    const type = pick(DEVICE_TYPES, rand);
    const prefix = pick(NAME_PREFIXES[type], rand);
    const region = pick(REGIONS, rand);
    const group = pick(GROUPS, rand);

    devices.push({
      id: `dev-${String(i).padStart(5, "0")}`,
      name: `${prefix}-${region.split("-")[0]}-${String(i).padStart(4, "0")}`,
      type,
      status: rand() < 0.92 ? "online" : rand() < 0.97 ? "degraded" : "offline",
      region,
      group,
      ip: generateIP(rand),
      os: pick(OS_OPTIONS, rand),
      metrics: generateInitialMetrics(rand),
      lastHeartbeat: Date.now() - Math.floor(rand() * 5000),
      tags: pickMultiple(TAGS_POOL, 1 + Math.floor(rand() * 3), rand),
    });
  }

  return devices;
}

/**
 * Gaussian random number approximation using Box-Muller
 */
function gaussianRandom(rand: () => number): number {
  const u1 = rand();
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1 || 0.001)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Random walk with mean reversion
 * Creates realistic metric fluctuations
 */
function randomWalk(
  current: number,
  mean: number,
  volatility: number,
  reversionStrength: number,
  min: number,
  max: number,
  rand: () => number,
): number {
  const reversion = (mean - current) * reversionStrength;
  const noise = gaussianRandom(rand) * volatility;
  const newValue = current + reversion + noise;
  return Math.min(max, Math.max(min, newValue));
}

/**
 * Generate realistic metric updates for a device
 */
export function updateDeviceMetrics(
  device: Device,
  rand: () => number,
  anomalyProbability: number,
  offlineProbability: number,
): DeviceUpdate {
  const isAnomaly = rand() < anomalyProbability;
  const goOffline = rand() < offlineProbability;
  const comeOnline = device.status === "offline" && rand() < 0.1;

  // Determine new status
  let newStatus: DeviceStatus | undefined;
  if (goOffline && device.status === "online") {
    newStatus = "offline";
  } else if (comeOnline) {
    newStatus = "online";
  } else if (device.status === "online") {
    if (isAnomaly) {
      newStatus = "degraded";
    }
  } else if (device.status === "degraded" && rand() < 0.15) {
    newStatus = "online";
  }

  // If device goes offline, return minimal update
  if (newStatus === "offline" || (device.status === "offline" && !comeOnline)) {
    return {
      id: device.id,
      status: newStatus || device.status,
      metrics: { uptime: device.metrics.uptime },
    };
  }

  // Generate metrics with random walk
  const vol = isAnomaly ? 8 : 2;
  const cpuMean = isAnomaly ? 85 + rand() * 15 : 35;
  const memMean = isAnomaly ? 80 + rand() * 15 : 50;

  const metrics: Partial<DeviceMetrics> = {
    cpu: randomWalk(device.metrics.cpu, cpuMean, vol, 0.1, 0, 100, rand),
    memory: randomWalk(
      device.metrics.memory,
      memMean,
      vol * 0.5,
      0.05,
      0,
      100,
      rand,
    ),
    disk: randomWalk(
      device.metrics.disk,
      device.metrics.disk,
      0.1,
      0.01,
      0,
      100,
      rand,
    ),
    networkLatency: randomWalk(
      device.metrics.networkLatency,
      isAnomaly ? 300 : 40,
      isAnomaly ? 50 : 10,
      0.15,
      1,
      1000,
      rand,
    ),
    networkIn: randomWalk(device.metrics.networkIn, 50, 5, 0.1, 0, 1000, rand),
    networkOut: randomWalk(device.metrics.networkOut, 25, 3, 0.1, 0, 500, rand),
    temperature: randomWalk(
      device.metrics.temperature,
      isAnomaly ? 80 : 45,
      isAnomaly ? 5 : 1,
      0.1,
      20,
      100,
      rand,
    ),
    uptime: device.metrics.uptime + 1,
  };

  return {
    id: device.id,
    status: newStatus,
    metrics,
    lastHeartbeat: Date.now(),
  };
}
