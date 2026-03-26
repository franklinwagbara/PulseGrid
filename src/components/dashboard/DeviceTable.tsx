"use client";

import React, { useCallback, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowUpDown, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFilterStore } from "@/lib/store/filter-store";
import { useUIStore } from "@/lib/store/ui-store";
import { useFilteredDevices } from "@/hooks/useFilteredDevices";
import { DeviceRow } from "./DeviceRow";
import { TABLE_ROW_HEIGHT, TABLE_OVERSCAN } from "@/lib/constants";
import type { SortField } from "@/lib/types";

const columns: { field: SortField; label: string; className: string }[] = [
  { field: "name", label: "Device", className: "w-[200px]" },
  { field: "status", label: "Type", className: "w-[90px] hidden lg:block" },
  { field: "region", label: "Region", className: "w-[100px] hidden xl:block" },
  { field: "cpu", label: "CPU", className: "w-[140px]" },
  { field: "memory", label: "Memory", className: "w-[140px] hidden md:block" },
  {
    field: "networkLatency",
    label: "Latency",
    className: "w-[130px] hidden lg:block",
  },
  { field: "disk", label: "Disk", className: "w-[60px] hidden xl:block" },
  {
    field: "lastHeartbeat",
    label: "Heartbeat",
    className: "w-[70px] text-right hidden md:block",
  },
];

export function DeviceTable() {
  const parentRef = useRef<HTMLDivElement>(null);
  const filteredDevices = useFilteredDevices();
  const sortBy = useFilterStore((s) => s.sortBy);
  const sortDirection = useFilterStore((s) => s.sortDirection);
  const setSort = useFilterStore((s) => s.setSort);
  const selectedDeviceIds = useUIStore((s) => s.selectedDeviceIds);
  const toggleDeviceSelection = useUIStore((s) => s.toggleDeviceSelection);
  const setFocusedDevice = useUIStore((s) => s.setFocusedDevice);

  const virtualizer = useVirtualizer({
    count: filteredDevices.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => TABLE_ROW_HEIGHT,
    overscan: TABLE_OVERSCAN,
  });

  const handleSort = useCallback(
    (field: SortField) => setSort(field),
    [setSort],
  );

  const handleSelect = useCallback(
    (id: string) => toggleDeviceSelection(id),
    [toggleDeviceSelection],
  );

  const handleFocus = useCallback(
    (id: string) => setFocusedDevice(id),
    [setFocusedDevice],
  );

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field)
      return (
        <ArrowUpDown size={11} className="opacity-0 group-hover:opacity-40" />
      );
    return sortDirection === "asc" ? (
      <ChevronUp size={11} className="text-brand-500" />
    ) : (
      <ChevronDown size={11} className="text-brand-500" />
    );
  };

  return (
    <div className="flex flex-col bg-surface-0 border border-border rounded-xl overflow-hidden flex-1">
      {/* Header */}
      <div className="flex items-center gap-0 px-3 h-9 bg-surface-1 border-b border-border flex-shrink-0">
        <div className="w-8 flex-shrink-0" />
        {columns.map(({ field, label, className }) => (
          <button
            key={field}
            onClick={() => handleSort(field)}
            className={cn(
              "flex items-center gap-1 text-2xs font-medium text-text-tertiary uppercase tracking-wider hover:text-text-secondary transition-colors group flex-shrink-0",
              className,
            )}
          >
            {label}
            <SortIcon field={field} />
          </button>
        ))}
      </div>

      {/* Virtualized rows */}
      <div ref={parentRef} className="flex-1 overflow-auto">
        {filteredDevices.length === 0 ? (
          <div className="flex items-center justify-center h-40 text-sm text-text-tertiary">
            No devices match the current filters
          </div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const device = filteredDevices[virtualRow.index];
              return (
                <div
                  key={device.id}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <DeviceRow
                    device={device}
                    isSelected={selectedDeviceIds.has(device.id)}
                    onSelect={handleSelect}
                    onFocus={handleFocus}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-3 py-2 border-t border-border bg-surface-1 text-2xs text-text-tertiary flex-shrink-0">
        <span>
          {filteredDevices.length.toLocaleString()} device
          {filteredDevices.length !== 1 ? "s" : ""}
          {selectedDeviceIds.size > 0 &&
            ` · ${selectedDeviceIds.size} selected`}
        </span>
        <span>Virtualized · {TABLE_OVERSCAN} overscan</span>
      </div>
    </div>
  );
}
