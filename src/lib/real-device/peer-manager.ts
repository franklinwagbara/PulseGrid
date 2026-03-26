/**
 * Peer Connection Manager
 *
 * Manages WebRTC peer-to-peer connections via PeerJS.
 * The dashboard acts as the "host" — it creates a Peer and
 * remote devices (phones, tablets, laptops) connect to it.
 *
 * Data channel carries JSON-encoded telemetry messages.
 */

import Peer, { DataConnection } from "peerjs";
import type {
  ConnectionStatus,
  PeerMessage,
  PeerInfoPayload,
  PeerTelemetryPayload,
  RealDeviceInfo,
  RealDeviceTelemetry,
} from "@/lib/types";

export type PeerEventHandler = {
  onStatusChange: (status: ConnectionStatus) => void;
  onDeviceConnected: (device: RealDeviceInfo) => void;
  onDeviceDisconnected: (peerId: string) => void;
  onTelemetry: (peerId: string, telemetry: RealDeviceTelemetry) => void;
  onError: (error: string) => void;
  onPeerIdReady: (peerId: string) => void;
};

export class PeerManager {
  private peer: Peer | null = null;
  private connections = new Map<string, DataConnection>();
  private connectedDevices = new Map<string, RealDeviceInfo>();
  private handlers: PeerEventHandler;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;

  constructor(handlers: PeerEventHandler) {
    this.handlers = handlers;
  }

  /**
   * Initialize as host — creates a Peer with a random ID,
   * waits for incoming connections from remote agents.
   */
  async startHost(): Promise<string> {
    this.handlers.onStatusChange("waiting");

    return new Promise((resolve, reject) => {
      // Use random ID with prefix for namespacing
      const id = `pulsegrid-${this.generateShortId()}`;

      this.peer = new Peer(id, {
        debug: 0, // silent in production
      });

      this.peer.on("open", (peerId) => {
        if (this.destroyed) return;
        this.handlers.onPeerIdReady(peerId);
        this.handlers.onStatusChange("waiting");
        this.startPingLoop();
        resolve(peerId);
      });

      this.peer.on("connection", (conn) => {
        this.handleIncomingConnection(conn);
      });

      this.peer.on("error", (err) => {
        if (this.destroyed) return;
        console.error("[PeerManager] Error:", err);
        this.handlers.onError(err.message || "Peer connection error");
        this.handlers.onStatusChange("error");
        reject(err);
      });

      this.peer.on("disconnected", () => {
        if (this.destroyed) return;
        // Try to reconnect to the signaling server
        if (this.peer && !this.peer.destroyed) {
          this.peer.reconnect();
        }
      });
    });
  }

  /**
   * Handle an incoming data connection from a remote agent.
   */
  private handleIncomingConnection(conn: DataConnection) {
    const peerId = conn.peer;

    conn.on("open", () => {
      if (this.destroyed) return;
      this.connections.set(peerId, conn);

      const deviceInfo: RealDeviceInfo = {
        peerId,
        name: `Device ${peerId.substring(peerId.length - 4)}`,
        connectedAt: Date.now(),
        lastTelemetry: null,
      };

      this.connectedDevices.set(peerId, deviceInfo);
      this.handlers.onDeviceConnected(deviceInfo);

      if (this.connectedDevices.size > 0) {
        this.handlers.onStatusChange("connected");
      }
    });

    conn.on("data", (data) => {
      if (this.destroyed) return;
      this.handleMessage(peerId, data as PeerMessage);
    });

    conn.on("close", () => {
      this.handleDisconnection(peerId);
    });

    conn.on("error", (err) => {
      console.error(`[PeerManager] Connection error with ${peerId}:`, err);
      this.handleDisconnection(peerId);
    });
  }

  /**
   * Process incoming messages from remote agents.
   */
  private handleMessage(peerId: string, message: PeerMessage) {
    switch (message.type) {
      case "info": {
        const info = message.payload as PeerInfoPayload;
        const device = this.connectedDevices.get(peerId);
        if (device) {
          device.name = info.name || device.name;
          this.connectedDevices.set(peerId, { ...device });
          this.handlers.onDeviceConnected({ ...device });
        }
        break;
      }
      case "telemetry": {
        const telemetry = message.payload as PeerTelemetryPayload;
        const device = this.connectedDevices.get(peerId);
        if (device) {
          device.lastTelemetry = telemetry;
          this.connectedDevices.set(peerId, device);
        }
        this.handlers.onTelemetry(peerId, telemetry);
        break;
      }
      case "pong": {
        // Connection alive — no-op
        break;
      }
      case "disconnect": {
        this.handleDisconnection(peerId);
        break;
      }
    }
  }

  /**
   * Clean up a disconnected peer.
   */
  private handleDisconnection(peerId: string) {
    const conn = this.connections.get(peerId);
    if (conn) {
      try {
        conn.close();
      } catch {
        /* already closed */
      }
      this.connections.delete(peerId);
    }
    this.connectedDevices.delete(peerId);
    this.handlers.onDeviceDisconnected(peerId);

    if (this.connectedDevices.size === 0) {
      this.handlers.onStatusChange("waiting");
    }
  }

  /**
   * Send a ping to all connected agents every 10s
   * to keep the data channel alive and detect stale connections.
   */
  private startPingLoop() {
    this.pingInterval = setInterval(() => {
      for (const [peerId, conn] of this.connections) {
        try {
          conn.send({ type: "ping", payload: null } satisfies PeerMessage);
        } catch {
          this.handleDisconnection(peerId);
        }
      }
    }, 10_000);
  }

  /**
   * Disconnect a specific remote device.
   */
  disconnectDevice(peerId: string) {
    const conn = this.connections.get(peerId);
    if (conn) {
      try {
        conn.send({
          type: "disconnect",
          payload: null,
        } satisfies PeerMessage);
      } catch {
        /* ignore */
      }
    }
    this.handleDisconnection(peerId);
  }

  /**
   * Get the current list of connected devices.
   */
  getConnectedDevices(): RealDeviceInfo[] {
    return Array.from(this.connectedDevices.values());
  }

  /**
   * Get the connection count.
   */
  getConnectionCount(): number {
    return this.connectedDevices.size;
  }

  /**
   * Tear down the manager and all connections.
   */
  destroy() {
    this.destroyed = true;

    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }

    for (const [, conn] of this.connections) {
      try {
        conn.close();
      } catch {
        /* ignore */
      }
    }
    this.connections.clear();
    this.connectedDevices.clear();

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        /* ignore */
      }
      this.peer = null;
    }

    this.handlers.onStatusChange("idle");
  }

  /**
   * Generate a short human-friendly ID (6 chars, alphanumeric).
   */
  private generateShortId(): string {
    const chars = "abcdefghjkmnpqrstuvwxyz23456789";
    let id = "";
    for (let i = 0; i < 6; i++) {
      id += chars[Math.floor(Math.random() * chars.length)];
    }
    return id;
  }
}
