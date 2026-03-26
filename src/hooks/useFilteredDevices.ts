/**
 * useFilteredDevices hook
 *
 * Efficiently filters and sorts the device list based on current
 * filter state. Uses memoization to avoid recomputation.
 */

"use client";

import { useMemo } from "react";
import { useDeviceStore } from "@/lib/store/device-store";
import { useFilterStore } from "@/lib/store/filter-store";
import { useRealDeviceStore } from "@/lib/store/real-device-store";
import type { Device, SortField } from "@/lib/types";

function matchesSearch(device: Device, query: string): boolean {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    device.name.toLowerCase().includes(q) ||
    device.id.toLowerCase().includes(q) ||
    device.ip.includes(q) ||
    device.region.toLowerCase().includes(q) ||
    device.group.toLowerCase().includes(q) ||
    device.type.toLowerCase().includes(q) ||
    device.tags.some((t) => t.toLowerCase().includes(q))
  );
}

function getSortValue(device: Device, field: SortField): string | number {
  switch (field) {
    case "name":
      return device.name;
    case "status":
      return device.status;
    case "cpu":
      return device.metrics.cpu;
    case "memory":
      return device.metrics.memory;
    case "disk":
      return device.metrics.disk;
    case "networkLatency":
      return device.metrics.networkLatency;
    case "lastHeartbeat":
      return device.lastHeartbeat;
    case "region":
      return device.region;
    default:
      return device.name;
  }
}

export function useFilteredDevices(): Device[] {
  const devices = useDeviceStore((s) => s.devices);
  const lastUpdateTime = useDeviceStore((s) => s.lastUpdateTime);
  const realDashboardDevices = useRealDeviceStore((s) => s.dashboardDevices);
  const search = useFilterStore((s) => s.search);
  const status = useFilterStore((s) => s.status);
  const cpuAbove = useFilterStore((s) => s.cpuAbove);
  const memoryAbove = useFilterStore((s) => s.memoryAbove);
  const region = useFilterStore((s) => s.region);
  const group = useFilterStore((s) => s.group);
  const type = useFilterStore((s) => s.type);
  const sortBy = useFilterStore((s) => s.sortBy);
  const sortDirection = useFilterStore((s) => s.sortDirection);

  return useMemo(() => {
    // Merge simulated devices with real connected devices
    let result = [
      ...Object.values(devices),
      ...Object.values(realDashboardDevices),
    ];

    // Apply filters
    if (search) {
      result = result.filter((d) => matchesSearch(d, search));
    }
    if (status !== "all") {
      result = result.filter((d) => d.status === status);
    }
    if (cpuAbove !== null) {
      result = result.filter((d) => d.metrics.cpu >= cpuAbove);
    }
    if (memoryAbove !== null) {
      result = result.filter((d) => d.metrics.memory >= memoryAbove);
    }
    if (region) {
      result = result.filter((d) => d.region === region);
    }
    if (group) {
      result = result.filter((d) => d.group === group);
    }
    if (type) {
      result = result.filter((d) => d.type === type);
    }

    // Sort
    result.sort((a, b) => {
      const aVal = getSortValue(a, sortBy);
      const bVal = getSortValue(b, sortBy);
      const cmp =
        typeof aVal === "string"
          ? aVal.localeCompare(bVal as string)
          : (aVal as number) - (bVal as number);
      return sortDirection === "asc" ? cmp : -cmp;
    });

    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    devices,
    realDashboardDevices,
    lastUpdateTime,
    search,
    status,
    cpuAbove,
    memoryAbove,
    region,
    group,
    type,
    sortBy,
    sortDirection,
  ]);
}
