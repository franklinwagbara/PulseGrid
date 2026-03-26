"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCheck,
  Trash2,
  Filter,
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

const severityFilters: { value: AlertSeverity | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "critical", label: "Critical" },
  { value: "warning", label: "Warning" },
  { value: "info", label: "Info" },
];

export function AlertsView() {
  const alerts = useAlertStore((s) => s.alerts);
  const acknowledgeAlert = useAlertStore((s) => s.acknowledgeAlert);
  const acknowledgeAll = useAlertStore((s) => s.acknowledgeAll);
  const clearAlerts = useAlertStore((s) => s.clearAlerts);
  const [severityFilter, setSeverityFilter] = useState<AlertSeverity | "all">(
    "all",
  );
  const [showAcknowledged, setShowAcknowledged] = useState(true);

  const filteredAlerts = useMemo(() => {
    let result = alerts;
    if (severityFilter !== "all") {
      result = result.filter((a) => a.severity === severityFilter);
    }
    if (!showAcknowledged) {
      result = result.filter((a) => !a.acknowledged);
    }
    return result;
  }, [alerts, severityFilter, showAcknowledged]);

  const counts = useMemo(
    () => ({
      total: alerts.length,
      critical: alerts.filter(
        (a) => a.severity === "critical" && !a.acknowledged,
      ).length,
      warning: alerts.filter((a) => a.severity === "warning" && !a.acknowledged)
        .length,
      info: alerts.filter((a) => a.severity === "info" && !a.acknowledged)
        .length,
    }),
    [alerts],
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-text-primary">Alerts</h1>
          <p className="text-xs text-text-tertiary mt-0.5">
            {counts.total} total · {counts.critical} critical · {counts.warning}{" "}
            warnings
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={acknowledgeAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-text-secondary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <CheckCheck size={14} />
            Acknowledge All
          </button>
          <button
            onClick={clearAlerts}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-severity-critical/70 hover:text-severity-critical hover:bg-severity-critical/10 transition-colors"
          >
            <Trash2 size={14} />
            Clear All
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <Filter size={13} className="text-text-tertiary" />
        <div className="flex gap-1">
          {severityFilters.map((sf) => (
            <button
              key={sf.value}
              onClick={() => setSeverityFilter(sf.value)}
              className={cn(
                "px-2.5 py-1 rounded-md text-2xs font-medium transition-colors",
                severityFilter === sf.value
                  ? "bg-brand-600/10 text-brand-500"
                  : "text-text-tertiary hover:text-text-secondary hover:bg-surface-2",
              )}
            >
              {sf.label}
            </button>
          ))}
        </div>
        <div className="w-px h-4 bg-border" />
        <label className="flex items-center gap-1.5 text-2xs text-text-tertiary cursor-pointer">
          <input
            type="checkbox"
            checked={showAcknowledged}
            onChange={(e) => setShowAcknowledged(e.target.checked)}
            className="w-3 h-3"
          />
          Show acknowledged
        </label>
      </div>

      {/* Alert List */}
      <div className="bg-surface-0 border border-border rounded-xl overflow-hidden">
        {filteredAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-text-tertiary">
            <AlertTriangle size={32} className="opacity-20 mb-3" />
            <p className="text-sm">No alerts match the current filter</p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filteredAlerts.map((alert) => {
              const Icon = severityIcons[alert.severity];
              return (
                <div
                  key={alert.id}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-1",
                    !alert.acknowledged && "bg-surface-1/50",
                  )}
                >
                  <div
                    className={cn(
                      "p-1.5 rounded-lg flex-shrink-0 mt-0.5 border",
                      getSeverityBgColor(alert.severity),
                    )}
                  >
                    <Icon
                      size={13}
                      className={getSeverityColor(alert.severity)}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-text-primary">{alert.message}</p>
                    <div className="flex items-center gap-3 mt-1">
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
                      <span className="text-2xs text-text-tertiary font-mono">
                        {alert.deviceName}
                      </span>
                      {alert.acknowledged && (
                        <span className="text-2xs text-text-tertiary italic">
                          acknowledged
                        </span>
                      )}
                    </div>
                  </div>
                  {!alert.acknowledged && (
                    <button
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="px-2 py-1 rounded-md text-2xs font-medium text-brand-500 hover:bg-brand-500/10 transition-colors flex-shrink-0"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
