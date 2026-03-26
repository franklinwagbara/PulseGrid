/**
 * useRealDevice Hook
 *
 * Manages the lifecycle of the PeerManager on the dashboard side.
 * Connects PeerJS events → real-device store → dashboard rendering.
 */

"use client";

import { useRef, useCallback } from "react";
import { PeerManager } from "@/lib/real-device/peer-manager";
import { useRealDeviceStore } from "@/lib/store/real-device-store";

export function useRealDevice() {
  const managerRef = useRef<PeerManager | null>(null);

  const startHost = useCallback(async () => {
    // Tear down existing manager if any
    if (managerRef.current) {
      managerRef.current.destroy();
      managerRef.current = null;
    }

    const store = useRealDeviceStore.getState();
    store.clear();

    const manager = new PeerManager({
      onStatusChange: (status) => {
        useRealDeviceStore.getState().setConnectionStatus(status);
      },
      onDeviceConnected: (device) => {
        useRealDeviceStore.getState().addDevice(device);
      },
      onDeviceDisconnected: (peerId) => {
        useRealDeviceStore.getState().removeDevice(peerId);
      },
      onTelemetry: (peerId, telemetry) => {
        useRealDeviceStore.getState().updateTelemetry(peerId, telemetry);
      },
      onError: (error) => {
        console.error("[useRealDevice] Error:", error);
      },
      onPeerIdReady: (peerId) => {
        useRealDeviceStore.getState().setHostPeerId(peerId);
      },
    });

    managerRef.current = manager;

    try {
      const peerId = await manager.startHost();
      return peerId;
    } catch (err) {
      console.error("[useRealDevice] Failed to start host:", err);
      useRealDeviceStore.getState().setConnectionStatus("error");
      throw err;
    }
  }, []);

  const stopHost = useCallback(() => {
    if (managerRef.current) {
      managerRef.current.destroy();
      managerRef.current = null;
    }
    useRealDeviceStore.getState().clear();
  }, []);

  const disconnectDevice = useCallback((peerId: string) => {
    if (managerRef.current) {
      managerRef.current.disconnectDevice(peerId);
    }
  }, []);

  return {
    startHost,
    stopHost,
    disconnectDevice,
  };
}
