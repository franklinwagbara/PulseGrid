"use client";

import React, { useCallback } from "react";
import { Search, X, Filter, Bookmark, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFilterStore } from "@/lib/store/filter-store";
import {
  REGIONS,
  GROUPS,
  DEVICE_TYPES,
  DEVICE_TYPE_LABELS,
} from "@/lib/constants";
import type { DeviceStatus, DeviceType } from "@/lib/types";

const statusOptions: { value: DeviceStatus | "all"; label: string }[] = [
  { value: "all", label: "All Status" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
  { value: "degraded", label: "Degraded" },
  { value: "maintenance", label: "Maintenance" },
];

const cpuOptions = [
  { value: null, label: "Any CPU" },
  { value: 50, label: "CPU > 50%" },
  { value: 70, label: "CPU > 70%" },
  { value: 80, label: "CPU > 80%" },
  { value: 90, label: "CPU > 90%" },
];

export function FilterPanel() {
  const search = useFilterStore((s) => s.search);
  const status = useFilterStore((s) => s.status);
  const cpuAbove = useFilterStore((s) => s.cpuAbove);
  const region = useFilterStore((s) => s.region);
  const group = useFilterStore((s) => s.group);
  const type = useFilterStore((s) => s.type);
  const presets = useFilterStore((s) => s.presets);
  const setSearch = useFilterStore((s) => s.setSearch);
  const setStatus = useFilterStore((s) => s.setStatus);
  const setCpuAbove = useFilterStore((s) => s.setCpuAbove);
  const setRegion = useFilterStore((s) => s.setRegion);
  const setGroup = useFilterStore((s) => s.setGroup);
  const setType = useFilterStore((s) => s.setType);
  const resetFilters = useFilterStore((s) => s.resetFilters);
  const loadPreset = useFilterStore((s) => s.loadPreset);
  const hasActive = useFilterStore((s) => s.hasActiveFilters);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value),
    [setSearch],
  );

  const isActive = hasActive();

  return (
    <div className="space-y-3">
      {/* Search Bar */}
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
        />
        <input
          type="text"
          value={search}
          onChange={handleSearchChange}
          placeholder="Search devices by name, IP, region, tag..."
          className="w-full h-9 pl-8 pr-8 rounded-lg bg-surface-1 border border-border text-xs text-text-primary placeholder:text-text-tertiary focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500/50 transition-all"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-text-tertiary hover:text-text-primary"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Filter Row */}
      <div className="flex items-center gap-2 flex-wrap">
        <Filter size={13} className="text-text-tertiary flex-shrink-0" />

        {/* Status */}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as DeviceStatus | "all")}
          className="h-7 px-2 rounded-md bg-surface-1 border border-border text-2xs text-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer"
        >
          {statusOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* CPU */}
        <select
          value={cpuAbove ?? ""}
          onChange={(e) =>
            setCpuAbove(e.target.value ? Number(e.target.value) : null)
          }
          className="h-7 px-2 rounded-md bg-surface-1 border border-border text-2xs text-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer"
        >
          {cpuOptions.map((opt) => (
            <option key={opt.label} value={opt.value ?? ""}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Region */}
        <select
          value={region ?? ""}
          onChange={(e) => setRegion(e.target.value || null)}
          className="h-7 px-2 rounded-md bg-surface-1 border border-border text-2xs text-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer"
        >
          <option value="">All Regions</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        {/* Group */}
        <select
          value={group ?? ""}
          onChange={(e) => setGroup(e.target.value || null)}
          className="h-7 px-2 rounded-md bg-surface-1 border border-border text-2xs text-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer"
        >
          <option value="">All Groups</option>
          {GROUPS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        {/* Type */}
        <select
          value={type ?? ""}
          onChange={(e) =>
            setType((e.target.value || null) as DeviceType | null)
          }
          className="h-7 px-2 rounded-md bg-surface-1 border border-border text-2xs text-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-500/30 cursor-pointer"
        >
          <option value="">All Types</option>
          {DEVICE_TYPES.map((t) => (
            <option key={t} value={t}>
              {DEVICE_TYPE_LABELS[t]}
            </option>
          ))}
        </select>

        {/* Reset */}
        {isActive && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 h-7 px-2 rounded-md text-2xs text-text-tertiary hover:text-text-primary hover:bg-surface-2 transition-colors"
          >
            <RotateCcw size={11} />
            Reset
          </button>
        )}

        {/* Separator */}
        <div className="w-px h-5 bg-border mx-1" />

        {/* Presets */}
        <div className="flex items-center gap-1">
          <Bookmark size={11} className="text-text-tertiary" />
          {presets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => loadPreset(preset.id)}
              className="h-6 px-2 rounded-md bg-surface-2 text-2xs text-text-secondary hover:bg-surface-3 hover:text-text-primary transition-colors"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
