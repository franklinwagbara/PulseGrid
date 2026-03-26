/**
 * UI Store
 *
 * Manages UI state: selections, panels, navigation, etc.
 */

import { create } from "zustand";

type ActiveView = "dashboard" | "devices" | "alerts" | "settings";

interface UIState {
  // Selection
  selectedDeviceIds: Set<string>;
  focusedDeviceId: string | null;

  // Panels
  isDetailPanelOpen: boolean;
  isSidebarCollapsed: boolean;
  isCommandPaletteOpen: boolean;

  // Navigation
  activeView: ActiveView;

  // Time Travel
  isTimeTravelActive: boolean;
  timeTravelPosition: number; // 0-1 slider position

  // Actions
  selectDevice: (id: string) => void;
  deselectDevice: (id: string) => void;
  toggleDeviceSelection: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  setFocusedDevice: (id: string | null) => void;
  setDetailPanel: (open: boolean) => void;
  toggleSidebar: () => void;
  setActiveView: (view: ActiveView) => void;
  setTimeTravelActive: (active: boolean) => void;
  setTimeTravelPosition: (position: number) => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedDeviceIds: new Set(),
  focusedDeviceId: null,
  isDetailPanelOpen: false,
  isSidebarCollapsed: false,
  isCommandPaletteOpen: false,
  activeView: "dashboard",
  isTimeTravelActive: false,
  timeTravelPosition: 1,

  selectDevice: (id) =>
    set((state) => {
      const next = new Set(state.selectedDeviceIds);
      next.add(id);
      return { selectedDeviceIds: next };
    }),

  deselectDevice: (id) =>
    set((state) => {
      const next = new Set(state.selectedDeviceIds);
      next.delete(id);
      return { selectedDeviceIds: next };
    }),

  toggleDeviceSelection: (id) =>
    set((state) => {
      const next = new Set(state.selectedDeviceIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedDeviceIds: next };
    }),

  selectAll: (ids) => set({ selectedDeviceIds: new Set(ids) }),

  clearSelection: () => set({ selectedDeviceIds: new Set() }),

  setFocusedDevice: (id) =>
    set({ focusedDeviceId: id, isDetailPanelOpen: id !== null }),

  setDetailPanel: (open) =>
    set({ isDetailPanelOpen: open, focusedDeviceId: open ? undefined : null }),

  toggleSidebar: () =>
    set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

  setActiveView: (view) => set({ activeView: view }),

  setTimeTravelActive: (active) =>
    set({ isTimeTravelActive: active, timeTravelPosition: active ? 1 : 1 }),

  setTimeTravelPosition: (position) => set({ timeTravelPosition: position }),
}));
