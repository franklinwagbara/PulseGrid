"use client";

import React from "react";
import {
  X,
  CheckCheck,
  AlertTriangle,
  AlertCircle,
  Info,
  Trash2,
} from "lucide-react";
import {
  cn,
  formatRelativeTime,
  getSeverityBgColor,
  getSeverityColor,
} from "@/lib/utils";
import { useAlertStore } from "@/lib/store/alert-store";
import type { AlertSeverity } from "@/lib/types";

const severityIcons: Record<AlertSeverity, typeof AlertTriangle> = {
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function AlertFeed() {
  const alerts = useAlertStore((s) => s.alerts);
  const isPanelOpen = useAlertStore((s) => s.isPanelOpen);
  const setPanel = useAlertStore((s) => s.setPanel);
  const acknowledgeAlert = useAlertStore((s) => s.acknowledgeAlert);
  const acknowledgeAll = useAlertStore((s) => s.acknowledgeAll);
  const clearAlerts = useAlertStore((s) => s.clearAlerts);
  const unacknowledgedCount = useAlertStore((s) => s.unacknowledgedCount);

  if (!isPanelOpen) return null;

  return (
    <div className="fixed right-0 top-0 bottom-0 w-96 bg-surface-0 border-l border-border z-50 flex flex-col shadow-xl animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2">
          <AlertTriangle size={16} className="text-severity-warning" />
          <h2 className="text-sm font-semibold text-text-primary">Alerts</h2>
          {unacknowledgedCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-2xs font-medium bg-severity-critical/10 text-severity-critical">
              {unacknowledgedCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={acknowledgeAll}
            className="p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
            title="Acknowledge all"
          >
            <CheckCheck size={14} />
          </button>
          <button
            onClick={clearAlerts}
            className="p-1.5 rounded-md text-text-tertiary hover:text-severity-critical hover:bg-surface-2 transition-colors"
            title="Clear all"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => setPanel(false)}
            className="p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Alert List */}
      <div className="flex-1 overflow-y-auto">
        {alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-text-tertiary">
            <AlertTriangle size={24} className="mb-2 opacity-30" />
            <p className="text-xs">No alerts</p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {alerts.map((alert) => {
              const Icon = severityIcons[alert.severity];
              return (
                <div
                  key={alert.id}
                  className={cn(
                    "px-4 py-3 transition-colors",
                    !alert.acknowledged && "bg-surface-1",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={cn(
                        "p-1 rounded-md flex-shrink-0 mt-0.5",
                        getSeverityBgColor(alert.severity),
                      )}
                    >
                      <Icon
                        size={12}
                        className={getSeverityColor(alert.severity)}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-text-primary leading-relaxed">
                        {alert.message}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-2xs text-text-tertiary">
                          {formatRelativeTime(alert.timestamp)}
                        </span>
                        <span
                          className={cn(
                            "text-2xs font-medium uppercase",
                            getSeverityColor(alert.severity),
                          )}
                        >
                          {alert.severity}
                        </span>
                      </div>
                    </div>
                    {!alert.acknowledged && (
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="text-2xs text-brand-500 hover:text-brand-400 font-medium flex-shrink-0"
                      >
                        Ack
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
