/**
 * Filter Store
 *
 * Manages search, filter, and sort state for the device table.
 * Supports saved filter presets.
 */

import { create } from "zustand";
import type {
  DeviceStatus,
  DeviceType,
  FilterPreset,
  FilterState,
  SortField,
} from "@/lib/types";
import { generateId } from "@/lib/utils";

interface FilterStoreState extends FilterState {
  presets: FilterPreset[];

  // Actions
  setSearch: (search: string) => void;
  setStatus: (status: DeviceStatus | "all") => void;
  setCpuAbove: (value: number | null) => void;
  setMemoryAbove: (value: number | null) => void;
  setRegion: (region: string | null) => void;
  setGroup: (group: string | null) => void;
  setType: (type: DeviceType | null) => void;
  setSort: (field: SortField, direction?: "asc" | "desc") => void;
  toggleSortDirection: () => void;
  resetFilters: () => void;
  savePreset: (name: string) => void;
  loadPreset: (id: string) => void;
  deletePreset: (id: string) => void;
  getFilterState: () => FilterState;
  hasActiveFilters: () => boolean;
}

const defaultFilters: FilterState = {
  search: "",
  status: "all",
  cpuAbove: null,
  memoryAbove: null,
  region: null,
  group: null,
  type: null,
  sortBy: "name",
  sortDirection: "asc",
};

export const useFilterStore = create<FilterStoreState>((set, get) => ({
  ...defaultFilters,
  presets: [
    {
      id: "preset-critical",
      name: "Critical Devices",
      filters: { ...defaultFilters, status: "all" as const, cpuAbove: 90 },
    },
    {
      id: "preset-offline",
      name: "Offline Devices",
      filters: { ...defaultFilters, status: "offline" as const },
    },
    {
      id: "preset-degraded",
      name: "Degraded",
      filters: { ...defaultFilters, status: "degraded" as const },
    },
  ],

  setSearch: (search) => set({ search }),
  setStatus: (status) => set({ status }),
  setCpuAbove: (cpuAbove) => set({ cpuAbove }),
  setMemoryAbove: (memoryAbove) => set({ memoryAbove }),
  setRegion: (region) => set({ region }),
  setGroup: (group) => set({ group }),
  setType: (type) => set({ type }),

  setSort: (field, direction) => {
    const state = get();
    if (field === state.sortBy && !direction) {
      set({ sortDirection: state.sortDirection === "asc" ? "desc" : "asc" });
    } else {
      set({ sortBy: field, sortDirection: direction ?? "asc" });
    }
  },

  toggleSortDirection: () => {
    set((state) => ({
      sortDirection: state.sortDirection === "asc" ? "desc" : "asc",
    }));
  },

  resetFilters: () => set(defaultFilters),

  savePreset: (name) => {
    const state = get();
    const preset: FilterPreset = {
      id: generateId(),
      name,
      filters: {
        search: state.search,
        status: state.status,
        cpuAbove: state.cpuAbove,
        memoryAbove: state.memoryAbove,
        region: state.region,
        group: state.group,
        type: state.type,
        sortBy: state.sortBy,
        sortDirection: state.sortDirection,
      },
    };
    set((s) => ({ presets: [...s.presets, preset] }));
  },

  loadPreset: (id) => {
    const preset = get().presets.find((p) => p.id === id);
    if (preset) set(preset.filters);
  },

  deletePreset: (id) => {
    set((state) => ({
      presets: state.presets.filter((p) => p.id !== id),
    }));
  },

  getFilterState: () => {
    const s = get();
    return {
      search: s.search,
      status: s.status,
      cpuAbove: s.cpuAbove,
      memoryAbove: s.memoryAbove,
      region: s.region,
      group: s.group,
      type: s.type,
      sortBy: s.sortBy,
      sortDirection: s.sortDirection,
    };
  },

  hasActiveFilters: () => {
    const s = get();
    return (
      s.search !== "" ||
      s.status !== "all" ||
      s.cpuAbove !== null ||
      s.memoryAbove !== null ||
      s.region !== null ||
      s.group !== null ||
      s.type !== null
    );
  },
}));
