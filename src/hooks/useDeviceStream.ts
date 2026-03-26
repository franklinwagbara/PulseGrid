/**
 * useDeviceStream hook
 *
 * Manages the lifecycle of the StreamManager, connecting
 * the Web Worker simulator to the Zustand stores.
 */

"use client";

import { useEffect, useRef, useCallback } from "react";
import { StreamManager } from "@/lib/streaming/stream-manager";
import { useDeviceStore } from "@/lib/store/device-store";
import { useAlertStore } from "@/lib/store/alert-store";
import { useSimulationStore } from "@/lib/store/simulation-store";
import type { SimulationConfig, DeviceAction } from "@/lib/types";

export function useDeviceStream() {
  const managerRef = useRef<StreamManager | null>(null);

  const initDevices = useDeviceStore((s) => s.initDevices);
  const batchUpdate = useDeviceStore((s) => s.batchUpdate);
  const addAlert = useAlertStore((s) => s.addAlert);
  const setRunning = useSimulationStore((s) => s.setRunning);
  const setConnected = useSimulationStore((s) => s.setConnected);
  const setBackpressureStats = useSimulationStore(
    (s) => s.setBackpressureStats,
  );
  const setSimulatorStats = useSimulationStore((s) => s.setSimulatorStats);

  // Initialize stream manager
  useEffect(() => {
    const manager = new StreamManager({
      onDevicesInit: (devices) => {
        initDevices(devices);
      },
      onDevicesUpdate: (updates) => {
        batchUpdate(updates);
      },
      onAlert: (alert) => {
        addAlert(alert);
      },
      onStatsUpdate: (stats) => {
        setSimulatorStats(stats);
      },
      onBackpressureUpdate: (stats) => {
        setBackpressureStats(stats);
      },
      onActionResult: (result) => {
        // Could add to a results store or show toast
        console.log("[Action Result]", result);
      },
      onConnectionChange: (connected) => {
        setConnected(connected);
      },
    });

    managerRef.current = manager;

    return () => {
      manager.destroy();
      managerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = useCallback(
    (config?: Partial<SimulationConfig>) => {
      if (managerRef.current) {
        managerRef.current.start(config);
        setRunning(true);
      }
    },
    [setRunning],
  );

  const stop = useCallback(() => {
    if (managerRef.current) {
      managerRef.current.stop();
      setRunning(false);
    }
  }, [setRunning]);

  const updateConfig = useCallback((config: Partial<SimulationConfig>) => {
    if (managerRef.current) {
      managerRef.current.updateConfig(config);
    }
  }, []);

  const executeAction = useCallback(
    (deviceId: string, action: DeviceAction) => {
      if (managerRef.current) {
        managerRef.current.executeAction(deviceId, action);
      }
    },
    [],
  );

  return {
    start,
    stop,
    updateConfig,
    executeAction,
    manager: managerRef,
  };
}
