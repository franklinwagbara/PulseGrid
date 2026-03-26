"use client";

import React, { useEffect, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  X,
  Smartphone,
  Copy,
  Check,
  Wifi,
  WifiOff,
  Unplug,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRealDeviceStore } from "@/lib/store/real-device-store";
import { useRealDevice } from "@/hooks/useRealDevice";

export function ConnectDeviceModal() {
  const isOpen = useRealDeviceStore((s) => s.isConnectModalOpen);
  const closeModal = useRealDeviceStore((s) => s.closeConnectModal);
  const connectionStatus = useRealDeviceStore((s) => s.connectionStatus);
  const hostPeerId = useRealDeviceStore((s) => s.hostPeerId);
  const realDevices = useRealDeviceStore((s) => s.realDevices);
  const realDeviceIds = useRealDeviceStore((s) => s.realDeviceIds);

  const { startHost, stopHost, disconnectDevice } = useRealDevice();
  const [copied, setCopied] = React.useState(false);

  // Start the PeerJS host when the modal opens
  useEffect(() => {
    if (isOpen && connectionStatus === "idle") {
      startHost().catch((err) => {
        console.error("Failed to start peer host:", err);
      });
    }
  }, [isOpen, connectionStatus, startHost]);

  // Clean up when modal closes (but don't destroy if devices are connected)
  const handleClose = useCallback(() => {
    closeModal();
    // Don't stop host — keep connections alive in background
  }, [closeModal]);

  const handleStopHost = useCallback(() => {
    stopHost();
    closeModal();
  }, [stopHost, closeModal]);

  const handleCopyCode = useCallback(async () => {
    if (!hostPeerId) return;
    try {
      await navigator.clipboard.writeText(hostPeerId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-HTTPS
      const ta = document.createElement("textarea");
      ta.value = hostPeerId;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [hostPeerId]);

  if (!isOpen) return null;

  const agentUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/agent?host=${hostPeerId || ""}`
      : "";

  const connectedCount = realDeviceIds.length;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-surface-0 border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-brand-600/10 flex items-center justify-center">
              <Smartphone size={18} className="text-brand-500" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                Connect Real Device
              </h2>
              <p className="text-2xs text-text-tertiary">
                Peer-to-peer via WebRTC — no server required
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Connection Status */}
          <div className="flex items-center gap-2 text-sm">
            <div
              className={cn(
                "w-2.5 h-2.5 rounded-full",
                connectionStatus === "connected"
                  ? "bg-status-online animate-pulse-dot"
                  : connectionStatus === "waiting"
                    ? "bg-amber-500 animate-pulse"
                    : connectionStatus === "error"
                      ? "bg-severity-critical"
                      : "bg-text-tertiary",
              )}
            />
            <span className="text-text-secondary capitalize">
              {connectionStatus === "waiting"
                ? "Waiting for devices..."
                : connectionStatus === "connected"
                  ? `${connectedCount} device${connectedCount !== 1 ? "s" : ""} connected`
                  : connectionStatus}
            </span>
          </div>

          {/* QR Code & Code */}
          {hostPeerId ? (
            <div className="space-y-4">
              {/* Instructions */}
              <div className="bg-surface-1 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-medium text-text-primary">
                  How to connect:
                </h3>
                <ol className="text-xs text-text-secondary space-y-2 list-decimal list-inside">
                  <li>Open the camera app on your phone</li>
                  <li>Scan the QR code below</li>
                  <li>
                    Or open this URL manually and enter the connection code
                  </li>
                </ol>
              </div>

              {/* QR Code */}
              <div className="flex justify-center">
                <div className="bg-white p-4 rounded-xl">
                  <QRCodeSVG
                    value={agentUrl}
                    size={180}
                    level="M"
                    includeMargin={false}
                  />
                </div>
              </div>

              {/* Connection Code */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-text-tertiary">
                  Connection Code
                </label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 px-4 py-2.5 bg-surface-2 border border-border rounded-lg text-sm font-mono text-text-primary text-center tracking-wider select-all">
                    {hostPeerId}
                  </code>
                  <button
                    onClick={handleCopyCode}
                    className={cn(
                      "p-2.5 rounded-lg border transition-colors",
                      copied
                        ? "bg-status-online/10 border-status-online/30 text-status-online"
                        : "border-border text-text-secondary hover:text-text-primary hover:bg-surface-2",
                    )}
                    title="Copy code"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

              {/* Agent URL */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-text-tertiary">
                  Agent Page URL
                </label>
                <p className="text-2xs text-text-tertiary bg-surface-1 px-3 py-2 rounded-lg font-mono break-all select-all">
                  {agentUrl}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 size={24} className="text-brand-500 animate-spin" />
              <span className="text-sm text-text-tertiary">
                Initializing peer connection...
              </span>
            </div>
          )}

          {/* Connected Devices List */}
          {connectedCount > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-text-tertiary">
                Connected Devices
              </h3>
              <div className="space-y-1.5">
                {realDeviceIds.map((peerId) => {
                  const device = realDevices[peerId];
                  if (!device) return null;
                  return (
                    <div
                      key={peerId}
                      className="flex items-center justify-between px-3 py-2.5 bg-surface-1 rounded-lg"
                    >
                      <div className="flex items-center gap-2.5">
                        <Wifi size={14} className="text-status-online" />
                        <div>
                          <div className="text-sm font-medium text-text-primary">
                            {device.name}
                          </div>
                          <div className="text-2xs text-text-tertiary">
                            {device.lastTelemetry?.platform ?? "Unknown"} •
                            Connected{" "}
                            {formatDuration(Date.now() - device.connectedAt)}{" "}
                            ago
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => disconnectDevice(peerId)}
                        className="p-1.5 rounded-md text-text-tertiary hover:text-severity-critical hover:bg-severity-critical/10 transition-colors"
                        title="Disconnect"
                      >
                        <Unplug size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-border bg-surface-1/50">
          <div className="flex items-center gap-1.5 text-2xs text-text-tertiary">
            <WifiOff size={12} />
            <span>Direct P2P — no data leaves your network</span>
          </div>
          {(connectionStatus === "waiting" ||
            connectionStatus === "connected") && (
            <button
              onClick={handleStopHost}
              className="px-3 py-1.5 rounded-lg text-xs text-severity-critical hover:bg-severity-critical/10 transition-colors"
            >
              Stop Hosting
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}
