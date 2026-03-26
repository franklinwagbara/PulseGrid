import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind classes with clsx for conditional styling
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format a number as a percentage string
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Format milliseconds latency
 */
export function formatLatency(ms: number): string {
  if (ms < 1) return "<1ms";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Format uptime in human readable
 */
export function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/**
 * Format timestamp to relative time
 */
export function formatRelativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  if (diff < 1000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

/**
 * Format timestamp to locale time string
 */
export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/**
 * Format number with abbreviation (1000 -> 1K)
 */
export function formatCompact(num: number): string {
  if (num < 1000) return num.toString();
  if (num < 1000000) return `${(num / 1000).toFixed(1)}K`;
  return `${(num / 1000000).toFixed(1)}M`;
}

/**
 * Generate a pseudo-random ID
 */
export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Clamp a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Throttle function execution
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number,
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return function (...args: Parameters<T>) {
    const now = Date.now();
    const remaining = delay - (now - lastCall);

    if (remaining <= 0) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      lastCall = now;
      fn(...args);
    } else if (!timeoutId) {
      timeoutId = setTimeout(() => {
        lastCall = Date.now();
        timeoutId = null;
        fn(...args);
      }, remaining);
    }
  };
}

/**
 * Compute percentile from sorted array
 */
export function percentile(sortedValues: number[], p: number): number {
  if (sortedValues.length === 0) return 0;
  const index = Math.ceil((p / 100) * sortedValues.length) - 1;
  return sortedValues[Math.max(0, index)];
}

/**
 * Get a consistent color for a device status
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case "online":
      return "text-status-online";
    case "offline":
      return "text-status-offline";
    case "degraded":
      return "text-status-degraded";
    case "maintenance":
      return "text-status-maintenance";
    default:
      return "text-text-secondary";
  }
}

/**
 * Get a consistent bg color for a device status
 */
export function getStatusBgColor(status: string): string {
  switch (status) {
    case "online":
      return "bg-status-online";
    case "offline":
      return "bg-status-offline";
    case "degraded":
      return "bg-status-degraded";
    case "maintenance":
      return "bg-status-maintenance";
    default:
      return "bg-gray-500";
  }
}

/**
 * Get severity color
 */
export function getSeverityColor(severity: string): string {
  switch (severity) {
    case "critical":
      return "text-severity-critical";
    case "warning":
      return "text-severity-warning";
    case "info":
      return "text-severity-info";
    default:
      return "text-text-secondary";
  }
}

/**
 * Get severity bg color
 */
export function getSeverityBgColor(severity: string): string {
  switch (severity) {
    case "critical":
      return "bg-severity-critical/10 border-severity-critical/20";
    case "warning":
      return "bg-severity-warning/10 border-severity-warning/20";
    case "info":
      return "bg-severity-info/10 border-severity-info/20";
    default:
      return "bg-surface-2";
  }
}

/**
 * Get metric severity based on thresholds
 */
export function getMetricSeverity(
  value: number,
  warningThreshold: number,
  criticalThreshold: number,
): "normal" | "warning" | "critical" {
  if (value >= criticalThreshold) return "critical";
  if (value >= warningThreshold) return "warning";
  return "normal";
}

/**
 * Get color class for metric severity
 */
export function getMetricColor(
  value: number,
  warningThreshold: number,
  criticalThreshold: number,
): string {
  const severity = getMetricSeverity(
    value,
    warningThreshold,
    criticalThreshold,
  );
  switch (severity) {
    case "critical":
      return "text-severity-critical";
    case "warning":
      return "text-severity-warning";
    default:
      return "text-text-primary";
  }
}
