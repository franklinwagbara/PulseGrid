/**
 * Stream Manager
 *
 * Orchestrates the connection between the device simulator (Web Worker)
 * and the application stores. Handles:
 * - Worker lifecycle management
 * - Backpressure buffering
 * - Alert generation from metrics
 * - Stats reporting
 */

import type {
  Device,
  DeviceUpdate,
  SimulationConfig,
  BackpressureStats,
  Alert,
  AlertSeverity,
  AlertType,
  SimulatorUpdatePayload,
  SimulatorStatsPayload,
  ActionResult,
  DeviceAction,
} from "@/lib/types";
import { EventBuffer } from "./event-buffer";
import { ALERT_THRESHOLDS, DEFAULT_BACKPRESSURE_CONFIG } from "@/lib/constants";
import { generateId } from "@/lib/utils";

export type StreamEventHandler = {
  onDevicesInit: (devices: Device[]) => void;
  onDevicesUpdate: (updates: DeviceUpdate[]) => void;
  onAlert: (alert: Alert) => void;
  onStatsUpdate: (stats: SimulatorStatsPayload) => void;
  onBackpressureUpdate: (stats: BackpressureStats) => void;
  onActionResult: (result: ActionResult) => void;
  onConnectionChange: (connected: boolean) => void;
};

export class StreamManager {
  private worker: Worker | null = null;
  private eventBuffer: EventBuffer<DeviceUpdate>;
  private handlers: StreamEventHandler;
  private isConnected = false;
  private deviceCache = new Map<string, Device>();
  private alertCooldowns = new Map<string, number>(); // deviceId:alertType -> last alert time
  private readonly ALERT_COOLDOWN_MS = 10000; // Minimum 10s between same alert type per device

  constructor(handlers: StreamEventHandler) {
    this.handlers = handlers;

    this.eventBuffer = new EventBuffer<DeviceUpdate>(
      DEFAULT_BACKPRESSURE_CONFIG,
      (updates) => this.processUpdates(updates),
      (stats) => handlers.onBackpressureUpdate(stats),
    );
  }

  /**
   * Start the simulation
   */
  start(config: Partial<SimulationConfig> = {}): void {
    if (this.worker) {
      this.stop();
    }

    try {
      this.worker = new Worker(
        new URL("../simulator/device-simulator.worker.ts", import.meta.url),
      );

      this.worker.onmessage = (event: MessageEvent) => {
        this.handleWorkerMessage(event.data);
      };

      this.worker.onerror = (error) => {
        console.error("[StreamManager] Worker error:", error);
        this.isConnected = false;
        this.handlers.onConnectionChange(false);
      };

      // Start the event buffer flush timer
      this.eventBuffer.start();

      // Send start command to worker
      this.worker.postMessage({ type: "start", payload: config });

      this.isConnected = true;
      this.handlers.onConnectionChange(true);
    } catch (error) {
      console.error("[StreamManager] Failed to create worker:", error);
      this.handlers.onConnectionChange(false);
    }
  }

  /**
   * Stop the simulation
   */
  stop(): void {
    if (this.worker) {
      this.worker.postMessage({ type: "stop" });
      this.worker.terminate();
      this.worker = null;
    }
    this.eventBuffer.stop();
    this.isConnected = false;
    this.handlers.onConnectionChange(false);
  }

  /**
   * Update simulation configuration
   */
  updateConfig(config: Partial<SimulationConfig>): void {
    if (this.worker) {
      this.worker.postMessage({ type: "config", payload: config });
    }
  }

  /**
   * Execute a device action
   */
  executeAction(deviceId: string, action: DeviceAction): void {
    if (this.worker) {
      this.worker.postMessage({
        type: "action",
        payload: { deviceId, action },
      });
    }
  }

  /**
   * Update backpressure configuration
   */
  updateBackpressureConfig(
    config: Partial<{ maxBufferSize: number; flushIntervalMs: number }>,
  ): void {
    this.eventBuffer.updateConfig({
      ...DEFAULT_BACKPRESSURE_CONFIG,
      ...config,
    });
  }

  /**
   * Get backpressure stats
   */
  getBackpressureStats(): BackpressureStats {
    return this.eventBuffer.getStats();
  }

  /**
   * Check if connected
   */
  get connected(): boolean {
    return this.isConnected;
  }

  /**
   * Destroy the stream manager
   */
  destroy(): void {
    this.stop();
    this.eventBuffer.destroy();
    this.deviceCache.clear();
    this.alertCooldowns.clear();
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  private handleWorkerMessage(data: { type: string; payload: unknown }): void {
    switch (data.type) {
      case "init": {
        const { devices } = data.payload as { devices: Device[] };
        this.deviceCache.clear();
        for (const device of devices) {
          this.deviceCache.set(device.id, device);
        }
        this.handlers.onDevicesInit(devices);
        break;
      }
      case "update": {
        const { updates } = data.payload as SimulatorUpdatePayload;
        // Push to backpressure buffer instead of processing directly
        this.eventBuffer.pushBatch(updates);
        break;
      }
      case "stats": {
        const stats = data.payload as SimulatorStatsPayload;
        this.handlers.onStatsUpdate(stats);
        break;
      }
      case "action_result": {
        const result = data.payload as ActionResult;
        this.handlers.onActionResult(result);
        break;
      }
      case "ready": {
        // Worker is initialized
        break;
      }
    }
  }

  /**
   * Process batched updates from the event buffer
   * This is called at controlled intervals (e.g., every 100ms)
   */
  private processUpdates(updates: DeviceUpdate[]): void {
    // Deduplicate: keep only the latest update per device
    const latestUpdates = new Map<string, DeviceUpdate>();
    for (const update of updates) {
      const existing = latestUpdates.get(update.id);
      if (existing) {
        // Merge updates, keeping latest values
        latestUpdates.set(update.id, {
          ...existing,
          ...update,
          metrics: { ...existing.metrics, ...update.metrics },
        });
      } else {
        latestUpdates.set(update.id, update);
      }
    }

    const deduped = Array.from(latestUpdates.values());

    // Update local cache and check for alerts
    for (const update of deduped) {
      const cached = this.deviceCache.get(update.id);
      if (cached) {
        if (update.status) cached.status = update.status as Device["status"];
        if (update.metrics) Object.assign(cached.metrics, update.metrics);
        if (update.lastHeartbeat) cached.lastHeartbeat = update.lastHeartbeat;

        // Check alert conditions
        this.checkAlerts(cached, update);
      }
    }

    // Notify store
    this.handlers.onDevicesUpdate(deduped);
  }

  /**
   * Check if metrics warrant alert generation
   */
  private checkAlerts(device: Device, update: DeviceUpdate): void {
    if (!update.metrics) return;

    const now = Date.now();
    const { cpu, memory, disk, networkLatency, temperature } = device.metrics;

    // CPU alert
    if (cpu >= ALERT_THRESHOLDS.cpu.critical) {
      this.maybeCreateAlert(
        device,
        "cpu_high",
        "critical",
        cpu,
        ALERT_THRESHOLDS.cpu.critical,
        now,
      );
    } else if (cpu >= ALERT_THRESHOLDS.cpu.warning) {
      this.maybeCreateAlert(
        device,
        "cpu_high",
        "warning",
        cpu,
        ALERT_THRESHOLDS.cpu.warning,
        now,
      );
    }

    // Memory alert
    if (memory >= ALERT_THRESHOLDS.memory.critical) {
      this.maybeCreateAlert(
        device,
        "memory_high",
        "critical",
        memory,
        ALERT_THRESHOLDS.memory.critical,
        now,
      );
    }

    // Latency alert
    if (networkLatency >= ALERT_THRESHOLDS.networkLatency.critical) {
      this.maybeCreateAlert(
        device,
        "latency_high",
        "critical",
        networkLatency,
        ALERT_THRESHOLDS.networkLatency.critical,
        now,
      );
    } else if (networkLatency >= ALERT_THRESHOLDS.networkLatency.warning) {
      this.maybeCreateAlert(
        device,
        "latency_high",
        "warning",
        networkLatency,
        ALERT_THRESHOLDS.networkLatency.warning,
        now,
      );
    }

    // Temperature alert
    if (temperature >= ALERT_THRESHOLDS.temperature.critical) {
      this.maybeCreateAlert(
        device,
        "temperature_high",
        "critical",
        temperature,
        ALERT_THRESHOLDS.temperature.critical,
        now,
      );
    }

    // Disk alert
    if (disk >= ALERT_THRESHOLDS.disk.critical) {
      this.maybeCreateAlert(
        device,
        "disk_high",
        "critical",
        disk,
        ALERT_THRESHOLDS.disk.critical,
        now,
      );
    }

    // Offline alert
    if (update.status === "offline") {
      this.maybeCreateAlert(device, "device_offline", "critical", 0, 0, now);
    }
  }

  private maybeCreateAlert(
    device: Device,
    type: AlertType,
    severity: AlertSeverity,
    value: number,
    threshold: number,
    now: number,
  ): void {
    const key = `${device.id}:${type}`;
    const lastAlert = this.alertCooldowns.get(key) ?? 0;

    if (now - lastAlert < this.ALERT_COOLDOWN_MS) return;

    this.alertCooldowns.set(key, now);

    const messages: Record<AlertType, string> = {
      cpu_high: `CPU at ${value.toFixed(1)}% on ${device.name}`,
      memory_high: `Memory at ${value.toFixed(1)}% on ${device.name}`,
      disk_high: `Disk at ${value.toFixed(1)}% on ${device.name}`,
      device_offline: `${device.name} went offline`,
      latency_high: `Network latency at ${Math.round(value)}ms on ${device.name}`,
      temperature_high: `Temperature at ${value.toFixed(1)}°C on ${device.name}`,
      anomaly_detected: `Anomaly detected on ${device.name}`,
    };

    this.handlers.onAlert({
      id: generateId(),
      deviceId: device.id,
      deviceName: device.name,
      type,
      severity,
      message: messages[type],
      value,
      threshold,
      timestamp: now,
      acknowledged: false,
    });
  }
}
