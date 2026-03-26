"use client";

import React from "react";
import {
  LayoutDashboard,
  Monitor,
  Bell,
  Settings,
  Activity,
  ChevronLeft,
  ChevronRight,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/lib/store/ui-store";
import { useAlertStore } from "@/lib/store/alert-store";

const navItems = [
  { id: "dashboard" as const, label: "Dashboard", icon: LayoutDashboard },
  { id: "devices" as const, label: "Devices", icon: Monitor },
  { id: "alerts" as const, label: "Alerts", icon: Bell },
  { id: "settings" as const, label: "Settings", icon: Settings },
];

export function Sidebar() {
  const activeView = useUIStore((s) => s.activeView);
  const setActiveView = useUIStore((s) => s.setActiveView);
  const isCollapsed = useUIStore((s) => s.isSidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const unacknowledgedCount = useAlertStore((s) => s.unacknowledgedCount);

  return (
    <aside
      className={cn(
        "flex flex-col bg-surface-0 border-r border-border h-screen transition-all duration-200 ease-out",
        isCollapsed ? "w-16" : "w-56",
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 h-14 border-b border-border flex-shrink-0">
        <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
          <Zap className="w-4.5 h-4.5 text-white" size={18} />
        </div>
        {!isCollapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-text-primary truncate">
              PulseGrid
            </span>
            <span className="text-2xs text-text-tertiary">v1.0</span>
          </div>
        )}
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {navItems.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          const showBadge = id === "alerts" && unacknowledgedCount > 0;

          return (
            <button
              key={id}
              onClick={() => setActiveView(id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors relative",
                isActive
                  ? "bg-brand-600/10 text-brand-500 font-medium"
                  : "text-text-secondary hover:bg-surface-2 hover:text-text-primary",
              )}
              title={isCollapsed ? label : undefined}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!isCollapsed && <span className="truncate">{label}</span>}
              {showBadge && (
                <span
                  className={cn(
                    "flex items-center justify-center min-w-[18px] h-[18px] rounded-full text-2xs font-medium bg-severity-critical text-white",
                    isCollapsed ? "absolute -top-0.5 -right-0.5" : "ml-auto",
                  )}
                >
                  {unacknowledgedCount > 99 ? "99+" : unacknowledgedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Status Indicator */}
      <div className="px-3 py-3 border-t border-border">
        {!isCollapsed && (
          <div className="flex items-center gap-2 text-2xs text-text-tertiary mb-2">
            <Activity size={12} className="text-status-online" />
            <span>System Active</span>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center p-1.5 rounded-md text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  );
}
