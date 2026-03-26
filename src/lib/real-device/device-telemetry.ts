/**
 * Device Telemetry Collector
 *
 * Collects real device metrics using browser Web APIs.
 * Runs on the remote agent (phone, tablet, laptop).
 *
 * Supported APIs:
 * - Battery Status API (battery level, charging state)
 * - Network Information API (connection type, downlink, RTT)
 * - navigator.deviceMemory (approximate RAM in GB)
 * - navigator.hardwareConcurrency (logical CPU cores)
 * - Navigator online status
 * - Screen dimensions
 * - Platform / User-Agent
 */

import type { RealDeviceTelemetry } from "@/lib/types";

interface BatteryManager {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
  addEventListener: (event: string, handler: () => void) => void;
  removeEventListener: (event: string, handler: () => void) => void;
}

interface NetworkInformation {
  type?: string;
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

declare global {
  interface Navigator {
    getBattery?: () => Promise<BatteryManager>;
    connection?: NetworkInformation;
    mozConnection?: NetworkInformation;
    webkitConnection?: NetworkInformation;
    deviceMemory?: number;
  }
}

/**
 * Collect a single telemetry snapshot from the device.
 */
export async function collectTelemetry(): Promise<RealDeviceTelemetry> {
  const battery = await getBatteryInfo();
  const network = getNetworkInfo();

  return {
    battery: battery.level,
    charging: battery.charging,
    networkType: network.type,
    networkDownlink: network.downlink,
    networkRtt: network.rtt,
    deviceMemory: navigator.deviceMemory ?? null,
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    platform: navigator.platform || "unknown",
    userAgent: navigator.userAgent,
    language: navigator.language,
    online: navigator.onLine,
    timestamp: Date.now(),
  };
}

/**
 * Get a human-readable device name from browser info.
 */
export function getDeviceName(): string {
  const ua = navigator.userAgent;

  // Try to extract model name from user agent
  const mobileMatch = ua.match(
    /\(([^)]*(?:iPhone|iPad|Android|Mobile)[^)]*)\)/,
  );
  if (mobileMatch) {
    const info = mobileMatch[1];
    // Simplify Android info
    if (info.includes("Android")) {
      const model = info.split(";").pop()?.trim().split(" Build")[0];
      if (model) return model;
      return "Android Device";
    }
    if (info.includes("iPhone")) return "iPhone";
    if (info.includes("iPad")) return "iPad";
  }

  // Desktop fallback
  if (ua.includes("Mac")) return "Mac";
  if (ua.includes("Windows")) return "Windows PC";
  if (ua.includes("Linux")) return "Linux Device";

  return `Device (${navigator.platform || "Unknown"})`;
}

async function getBatteryInfo(): Promise<{
  level: number | null;
  charging: boolean | null;
}> {
  try {
    if (navigator.getBattery) {
      const battery = await navigator.getBattery();
      return {
        level: Math.round(battery.level * 100),
        charging: battery.charging,
      };
    }
  } catch {
    // API not available or permission denied
  }
  return { level: null, charging: null };
}

function getNetworkInfo(): {
  type: string | null;
  downlink: number | null;
  rtt: number | null;
} {
  const conn =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;

  if (conn) {
    return {
      type: conn.effectiveType || conn.type || null,
      downlink: conn.downlink ?? null,
      rtt: conn.rtt ?? null,
    };
  }

  return { type: null, downlink: null, rtt: null };
}
