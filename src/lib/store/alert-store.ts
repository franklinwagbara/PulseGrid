/**
 * Alert Store
 *
 * Manages real-time alerts with severity levels,
 * acknowledgment, and toast notifications.
 */

import { create } from "zustand";
import type { Alert, AlertSeverity } from "@/lib/types";
import { MAX_VISIBLE_ALERTS } from "@/lib/constants";

interface AlertState {
  alerts: Alert[];
  unacknowledgedCount: number;
  toasts: Alert[];
  isPanelOpen: boolean;

  // Actions
  addAlert: (alert: Alert) => void;
  acknowledgeAlert: (id: string) => void;
  acknowledgeAll: () => void;
  dismissToast: (id: string) => void;
  clearAlerts: () => void;
  togglePanel: () => void;
  setPanel: (open: boolean) => void;
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  unacknowledgedCount: 0,
  toasts: [],
  isPanelOpen: false,

  addAlert: (alert: Alert) => {
    set((state) => {
      const newAlerts = [alert, ...state.alerts];
      // Cap alerts list
      if (newAlerts.length > MAX_VISIBLE_ALERTS) {
        newAlerts.length = MAX_VISIBLE_ALERTS;
      }

      // Only show toast for warning and critical
      const newToasts =
        alert.severity !== "info"
          ? [alert, ...state.toasts].slice(0, 5)
          : state.toasts;

      return {
        alerts: newAlerts,
        unacknowledgedCount: state.unacknowledgedCount + 1,
        toasts: newToasts,
      };
    });

    // Auto-dismiss toast after 5 seconds
    setTimeout(() => {
      get().dismissToast(alert.id);
    }, 5000);
  },

  acknowledgeAlert: (id: string) => {
    set((state) => {
      const alerts = state.alerts.map((a) =>
        a.id === id ? { ...a, acknowledged: true } : a,
      );
      return {
        alerts,
        unacknowledgedCount: alerts.filter((a) => !a.acknowledged).length,
      };
    });
  },

  acknowledgeAll: () => {
    set((state) => ({
      alerts: state.alerts.map((a) => ({ ...a, acknowledged: true })),
      unacknowledgedCount: 0,
    }));
  },

  dismissToast: (id: string) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearAlerts: () => {
    set({
      alerts: [],
      unacknowledgedCount: 0,
      toasts: [],
    });
  },

  togglePanel: () => {
    set((state) => ({ isPanelOpen: !state.isPanelOpen }));
  },

  setPanel: (open: boolean) => {
    set({ isPanelOpen: open });
  },
}));
