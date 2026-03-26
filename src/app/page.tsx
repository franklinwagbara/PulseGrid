"use client";

import React, { useCallback, useState, useEffect } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { MetricsSummary } from "@/components/dashboard/MetricsSummary";
import { DeviceTable } from "@/components/dashboard/DeviceTable";
import { FilterPanel } from "@/components/filters/FilterPanel";
import { AlertFeed } from "@/components/alerts/AlertFeed";
import { AlertToasts } from "@/components/alerts/AlertToasts";
import { DeviceDetail } from "@/components/device-detail/DeviceDetail";
import { BulkActions } from "@/components/actions/BulkActions";
import { AggregatedCharts } from "@/components/charts/AggregatedCharts";
import { SettingsModal } from "@/components/settings/SettingsModal";
import { ConnectDeviceModal } from "@/components/connect/ConnectDeviceModal";
import { AlertsView } from "@/components/views/AlertsView";
import { SettingsView } from "@/components/views/SettingsView";
import { useDeviceStream } from "@/hooks/useDeviceStream";
import { useSimulationStore } from "@/lib/store/simulation-store";
import { useUIStore } from "@/lib/store/ui-store";
import { DEFAULT_SIMULATION_CONFIG } from "@/lib/constants";
import type { DeviceAction, SimulationConfig } from "@/lib/types";

export default function HomePage() {
  const { start, stop, updateConfig, executeAction } = useDeviceStream();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const isRunning = useSimulationStore((s) => s.isRunning);
  const activeView = useUIStore((s) => s.activeView);

  // Auto-start simulation on mount
  useEffect(() => {
    if (!isRunning) {
      start(DEFAULT_SIMULATION_CONFIG);
    }
    return () => {
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStart = useCallback(() => {
    start(useSimulationStore.getState().config);
  }, [start]);

  const handleStop = useCallback(() => {
    stop();
  }, [stop]);

  const handleAction = useCallback(
    (deviceId: string, action: DeviceAction) => {
      executeAction(deviceId, action);
    },
    [executeAction],
  );

  const handleBulkAction = useCallback(
    (deviceIds: string[], action: DeviceAction) => {
      for (const id of deviceIds) {
        executeAction(id, action);
      }
    },
    [executeAction],
  );

  const handleApplySettings = useCallback(
    (config: Partial<SimulationConfig>) => {
      useSimulationStore.getState().updateConfig(config);
      if (isRunning) {
        stop();
        setTimeout(() => start(config), 100);
      }
    },
    [isRunning, start, stop],
  );

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          onStart={handleStart}
          onStop={handleStop}
          onOpenSettings={() => setSettingsOpen(true)}
        />
        <main className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeView === "dashboard" && (
            <>
              <MetricsSummary />
              <AggregatedCharts />
              <FilterPanel />
              <BulkActions onAction={handleBulkAction} />
              <DeviceTable />
            </>
          )}
          {activeView === "devices" && (
            <>
              <FilterPanel />
              <BulkActions onAction={handleBulkAction} />
              <DeviceTable />
            </>
          )}
          {activeView === "alerts" && <AlertsView />}
          {activeView === "settings" && (
            <SettingsView onApply={handleApplySettings} />
          )}
        </main>
      </div>

      {/* Overlays */}
      <DeviceDetail onAction={handleAction} />
      <AlertFeed />
      <AlertToasts />
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onApply={handleApplySettings}
      />
      <ConnectDeviceModal />
    </div>
  );
}
