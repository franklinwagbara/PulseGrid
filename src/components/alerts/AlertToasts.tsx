"use client";

import React from "react";
import { X, AlertCircle, AlertTriangle, Info } from "lucide-react";
import { cn, getSeverityBgColor, getSeverityColor } from "@/lib/utils";
import { useAlertStore } from "@/lib/store/alert-store";
import type { AlertSeverity } from "@/lib/types";

const severityIcons: Record<AlertSeverity, typeof AlertTriangle> = {
  critical: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export function AlertToasts() {
  const toasts = useAlertStore((s) => s.toasts);
  const dismissToast = useAlertStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => {
        const Icon = severityIcons[toast.severity];
        return (
          <div
            key={toast.id}
            className={cn(
              "flex items-start gap-2.5 p-3 rounded-lg border shadow-lg animate-slide-up",
              "bg-surface-0",
              getSeverityBgColor(toast.severity),
            )}
          >
            <Icon
              size={14}
              className={cn(
                "flex-shrink-0 mt-0.5",
                getSeverityColor(toast.severity),
              )}
            />
            <p className="text-xs text-text-primary flex-1 leading-relaxed">
              {toast.message}
            </p>
            <button
              onClick={() => dismissToast(toast.id)}
              className="p-0.5 rounded text-text-tertiary hover:text-text-primary flex-shrink-0"
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
