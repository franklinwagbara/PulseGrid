"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Peer, { DataConnection } from "peerjs";
import type { PeerMessage, RealDeviceTelemetry } from "@/lib/types";
import {
  collectTelemetry,
  getDeviceName,
} from "@/lib/real-device/device-telemetry";

type AgentStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

export default function AgentPage() {
  const [status, setStatus] = useState<AgentStatus>("idle");
  const [hostId, setHostId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<RealDeviceTelemetry | null>(null);
  const [sentCount, setSentCount] = useState(0);
  const connRef = useRef<DataConnection | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Read hostId from URL search params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("host");
    if (id) {
      setHostId(id);
    }
  }, []);

  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (connRef.current) {
      try {
        connRef.current.close();
      } catch {
        /* ignore */
      }
      connRef.current = null;
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy();
      } catch {
        /* ignore */
      }
      peerRef.current = null;
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const connect = useCallback(async () => {
    if (!hostId.trim()) {
      setError("Please enter the connection code from the dashboard.");
      return;
    }

    cleanup();
    setStatus("connecting");
    setError(null);
    setSentCount(0);

    try {
      const peer = new Peer({ debug: 0 });
      peerRef.current = peer;

      peer.on("open", () => {
        // Connect to the dashboard host
        const conn = peer.connect(hostId.trim(), { reliable: true });
        connRef.current = conn;

        conn.on("open", async () => {
          setStatus("connected");

          // Send device info
          const name = getDeviceName();
          conn.send({
            type: "info",
            payload: {
              name,
              platform: navigator.platform,
              userAgent: navigator.userAgent,
            },
          } satisfies PeerMessage);

          // Send initial telemetry
          const initial = await collectTelemetry();
          setTelemetry(initial);
          conn.send({
            type: "telemetry",
            payload: initial,
          } satisfies PeerMessage);
          setSentCount(1);

          // Start periodic telemetry collection (every 3 seconds)
          intervalRef.current = setInterval(async () => {
            try {
              const t = await collectTelemetry();
              setTelemetry(t);
              if (connRef.current?.open) {
                connRef.current.send({
                  type: "telemetry",
                  payload: t,
                } satisfies PeerMessage);
                setSentCount((c) => c + 1);
              }
            } catch (err) {
              console.error("Telemetry collection error:", err);
            }
          }, 3000);
        });

        conn.on("data", (data) => {
          const msg = data as PeerMessage;
          if (msg.type === "ping") {
            conn.send({ type: "pong", payload: null } satisfies PeerMessage);
          }
          if (msg.type === "disconnect") {
            cleanup();
            setStatus("disconnected");
          }
        });

        conn.on("close", () => {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setStatus("disconnected");
        });

        conn.on("error", (err) => {
          setError(`Connection error: ${err.message}`);
          setStatus("error");
        });
      });

      peer.on("error", (err) => {
        setError(
          err.type === "peer-unavailable"
            ? "Dashboard not found. Check the connection code."
            : `Connection failed: ${err.message}`,
        );
        setStatus("error");
      });
    } catch (err) {
      setError(`Failed to connect: ${String(err)}`);
      setStatus("error");
    }
  }, [hostId, cleanup]);

  const disconnect = useCallback(() => {
    if (connRef.current?.open) {
      connRef.current.send({
        type: "disconnect",
        payload: null,
      } satisfies PeerMessage);
    }
    cleanup();
    setStatus("disconnected");
  }, [cleanup]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 text-white">
      {/* Header */}
      <header className="px-4 py-6 text-center border-b border-gray-800">
        <div className="flex items-center justify-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-cyan-600 flex items-center justify-center">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
            >
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          <h1 className="text-xl font-bold">PulseGrid Agent</h1>
        </div>
        <p className="text-sm text-gray-400">
          Connect this device to the PulseGrid dashboard
        </p>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-6">
        {/* Status Indicator */}
        <div className="flex items-center justify-center gap-2">
          <div
            className={`w-3 h-3 rounded-full ${
              status === "connected"
                ? "bg-emerald-500 animate-pulse"
                : status === "connecting"
                  ? "bg-amber-500 animate-pulse"
                  : status === "error"
                    ? "bg-red-500"
                    : "bg-gray-600"
            }`}
          />
          <span className="text-sm font-medium capitalize">{status}</span>
        </div>

        {/* Connection Form */}
        {status !== "connected" && (
          <div className="bg-gray-800/50 rounded-xl p-5 border border-gray-700/50 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Connection Code
              </label>
              <input
                type="text"
                value={hostId}
                onChange={(e) => setHostId(e.target.value)}
                placeholder="pulsegrid-xxxxxx"
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent text-center font-mono tracking-wider"
                disabled={status === "connecting"}
              />
              <p className="mt-2 text-xs text-gray-500">
                Enter the code shown on the PulseGrid dashboard
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={connect}
              disabled={status === "connecting" || !hostId.trim()}
              className="w-full py-3 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-700 disabled:text-gray-500 font-medium text-sm transition-colors"
            >
              {status === "connecting" ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      className="opacity-25"
                    />
                    <path
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      className="opacity-75"
                    />
                  </svg>
                  Connecting...
                </span>
              ) : (
                "Connect to Dashboard"
              )}
            </button>
          </div>
        )}

        {/* Connected State */}
        {status === "connected" && (
          <>
            {/* Live Telemetry Display */}
            <div className="bg-gray-800/50 rounded-xl p-5 border border-emerald-500/20 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-gray-200">
                  Live Telemetry
                </h2>
                <span className="text-xs text-gray-500">
                  {sentCount} updates sent
                </span>
              </div>

              {telemetry && (
                <div className="grid grid-cols-2 gap-3">
                  <TelemetryCard
                    label="Battery"
                    value={
                      telemetry.battery !== null
                        ? `${telemetry.battery}%`
                        : "N/A"
                    }
                    sub={
                      telemetry.charging !== null
                        ? telemetry.charging
                          ? "⚡ Charging"
                          : "🔋 On battery"
                        : undefined
                    }
                    color={
                      telemetry.battery !== null && telemetry.battery < 20
                        ? "red"
                        : "emerald"
                    }
                  />
                  <TelemetryCard
                    label="Network"
                    value={telemetry.networkType ?? "Unknown"}
                    sub={
                      telemetry.networkDownlink !== null
                        ? `${telemetry.networkDownlink} Mbps`
                        : undefined
                    }
                    color="cyan"
                  />
                  <TelemetryCard
                    label="Latency"
                    value={
                      telemetry.networkRtt !== null
                        ? `${telemetry.networkRtt}ms`
                        : "N/A"
                    }
                    color={
                      telemetry.networkRtt !== null &&
                      telemetry.networkRtt > 200
                        ? "amber"
                        : "cyan"
                    }
                  />
                  <TelemetryCard
                    label="Memory"
                    value={
                      telemetry.deviceMemory !== null
                        ? `${telemetry.deviceMemory} GB`
                        : "N/A"
                    }
                    color="violet"
                  />
                  <TelemetryCard
                    label="CPU Cores"
                    value={
                      telemetry.hardwareConcurrency !== null
                        ? `${telemetry.hardwareConcurrency}`
                        : "N/A"
                    }
                    color="amber"
                  />
                  <TelemetryCard
                    label="Screen"
                    value={`${telemetry.screenWidth}×${telemetry.screenHeight}`}
                    color="gray"
                  />
                  <TelemetryCard
                    label="Online"
                    value={telemetry.online ? "Yes" : "No"}
                    color={telemetry.online ? "emerald" : "red"}
                  />
                  <TelemetryCard
                    label="Platform"
                    value={telemetry.platform}
                    color="gray"
                  />
                </div>
              )}
            </div>

            {/* Disconnect Button */}
            <button
              onClick={disconnect}
              className="w-full py-3 rounded-lg bg-red-600/80 hover:bg-red-600 font-medium text-sm transition-colors"
            >
              Disconnect
            </button>
          </>
        )}

        {/* Disconnected State */}
        {status === "disconnected" && (
          <div className="text-center space-y-4">
            <div className="text-4xl">👋</div>
            <p className="text-gray-400">Disconnected from the dashboard.</p>
            <button
              onClick={() => {
                setStatus("idle");
                setError(null);
              }}
              className="px-6 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm font-medium transition-colors"
            >
              Reconnect
            </button>
          </div>
        )}

        {/* Info */}
        <div className="text-center text-xs text-gray-600 space-y-1">
          <p>Telemetry is sent directly to the dashboard via WebRTC.</p>
          <p>No data is stored on any server.</p>
        </div>
      </main>
    </div>
  );
}

// ─── Telemetry Card Component ───────────────────────────────────────────────

function TelemetryCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color: "emerald" | "cyan" | "amber" | "red" | "violet" | "gray";
}) {
  const colorMap = {
    emerald: "text-emerald-400",
    cyan: "text-cyan-400",
    amber: "text-amber-400",
    red: "text-red-400",
    violet: "text-violet-400",
    gray: "text-gray-400",
  };

  return (
    <div className="bg-gray-900/50 rounded-lg p-3">
      <div className="text-2xs text-gray-500 mb-1">{label}</div>
      <div className={`text-sm font-semibold ${colorMap[color]} truncate`}>
        {value}
      </div>
      {sub && <div className="text-2xs text-gray-500 mt-0.5">{sub}</div>}
    </div>
  );
}
