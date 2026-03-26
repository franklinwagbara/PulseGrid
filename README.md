# PulseGrid — Real-Time Remote Device Monitoring & Control Platform

A high-performance Next.js dashboard that streams, renders, and controls 10,000+ simulated IoT devices in real-time — entirely in the browser, with zero backend dependencies.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Performance Optimizations](#performance-optimizations)
- [Backpressure Strategy](#backpressure-strategy)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Deployment](#deployment)
- [Configuration](#configuration)

---

## Overview

PulseGrid is a production-ready monitoring dashboard that simulates a fleet of remote IoT/edge devices and visualizes their telemetry (CPU, memory, latency, disk, temperature) in real-time. It demonstrates advanced front-end engineering patterns:

- **Web Worker isolation** — Simulation runs off the main thread
- **Backpressure buffering** — Prevents UI stalls from bursty data
- **Virtualized rendering** — Only visible rows are in the DOM
- **Selective subscriptions** — Components re-render only when their slice of state changes

The entire platform (simulation + dashboard) runs client-side, making it deployable to any static host including **Netlify**.

---

## Key Features

| Category                 | Feature                                                                                                                                 |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Streaming**            | Web Worker simulator producing realistic telemetry with random-walk metrics, mean reversion, and configurable anomaly injection         |
| **Backpressure**         | `EventBuffer` with configurable flush intervals, max buffer size, and drop strategies (oldest/newest) to absorb update bursts           |
| **Virtualized Table**    | `@tanstack/react-virtual` renders only visible device rows out of 10K+, with 48px fixed-height rows and 10-row overscan                 |
| **Real-Time Charts**     | Sparklines (custom SVG), area charts (Recharts) with threshold-based coloring and zero-animation mode for live data                     |
| **Alert Engine**         | Threshold-based alert generation with WARNING/CRITICAL severity, per-device cooldowns, toast notifications, and a filterable alert feed |
| **Device Actions**       | Restart, shutdown, diagnose, send command, firmware update, clear cache — both single-device and bulk operations                        |
| **Filtering**            | Full-text search across name/IP/region/tags, multi-criteria filters (status, CPU, memory, region, group, type), saveable presets        |
| **Dark Mode**            | CSS-variable-based theming via `next-themes` with `class` strategy — instant toggle, no FOUC                                            |
| **Settings**             | Runtime-configurable: device count (100–10K), update frequency (200ms–5s), anomaly/offline rates, batch sizes                           |
| **Aggregated Analytics** | Status distribution pie chart, average + P95 metric bars, streaming performance stats                                                   |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Main Thread                        │
│                                                         │
│  ┌───────────┐   ┌──────────────┐   ┌───────────────┐  │
│  │  React UI ├──▶│ Zustand      ├──▶│ Hooks         │  │
│  │ Components│   │ Stores (5)   │   │ (filtered,    │  │
│  │           │◀──┤              │◀──┤  streamed)    │  │
│  └───────────┘   └──────┬───────┘   └───────────────┘  │
│                         │                               │
│                  ┌──────┴───────┐                        │
│                  │ StreamManager│                        │
│                  │ + EventBuffer│                        │
│                  └──────┬───────┘                        │
│                         │ postMessage                    │
├─────────────────────────┼───────────────────────────────┤
│                         │           Worker Thread        │
│                  ┌──────┴───────┐                        │
│                  │  Device      │                        │
│                  │  Simulator   │                        │
│                  │  Worker      │                        │
│                  └──────────────┘                        │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. **Worker** — `device-simulator.worker.ts` runs in a dedicated thread, generating device updates at a configurable interval using a seeded PRNG with Gaussian random walk for realistic metric fluctuations.

2. **StreamManager** — Bridges the Worker ↔ Stores boundary. On each Worker message batch, raw updates are pushed into the `EventBuffer`.

3. **EventBuffer** — Accumulates updates during a configurable flush interval (default 100ms). When the buffer exceeds `maxBufferSize`, the configured drop strategy kicks in (oldest-first by default). On flush, deduplicates updates per device (keeping the latest), then pushes to stores.

4. **Zustand Stores** — Five independent stores with selective subscriptions:
   - `device-store` — Device map, IDs, metrics history (windowed to 60 points), aggregated stats
   - `alert-store` — Alerts (capped at 100), toasts (capped at 5) with auto-dismiss
   - `filter-store` — Active filter criteria + presets
   - `simulation-store` — Running state, config, backpressure stats
   - `ui-store` — Selection, focused device, active view, panel states

5. **React Components** — Consume store slices via selector functions, minimizing re-renders. The device table is virtualized; sparklines and charts use zero-animation mode.

### Design Decisions

| Decision                      | Rationale                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Web Worker for simulation** | Keeps 10K device tick calculations off the main thread. The UI thread never blocks on data generation.                                |
| **Client-side only**          | Enables Netlify deployment. No WebSocket server needed. The Worker acts as the "server".                                              |
| **Zustand over Redux**        | Minimal boilerplate, excellent TypeScript support, built-in selector-based subscriptions that prevent unnecessary re-renders.         |
| **CSS variables for theming** | Single source of truth for colors. Instant theme switch via class toggle. No JS-based style recalculation.                            |
| **Windowed metrics history**  | Fixed 60-point window per device per metric prevents unbounded memory growth when running 10K+ devices.                               |
| **Immutable batch updates**   | Device store creates new object references on every batch, ensuring React's shallow comparison triggers re-renders only where needed. |

---

## Performance Optimizations

### Rendering

- **Virtualized table** — `@tanstack/react-virtual` ensures only ~20-30 DOM rows exist regardless of device count. 48px fixed row height enables position calculation without measurement.
- **`React.memo`** — All leaf components (`DeviceRow`, `StatusBadge`, `Sparkline`) are memoized to prevent re-renders when parent state changes.
- **Selective store subscriptions** — Components subscribe to specific state slices (e.g., `useDeviceStore(s => s.aggregated)`) rather than the full store.
- **Zero-animation charts** — Recharts `animationDuration={0}` prevents layout thrashing from continuous animation during live updates.

### Data Processing

- **Off-thread simulation** — Web Worker handles all device generation and metric calculation, freeing the main thread for rendering.
- **Deduplication on flush** — When multiple updates arrive for the same device within a flush window, only the latest is applied to the store.
- **Batched store updates** — All devices in a flush cycle are applied in a single `setState` call, triggering one re-render cycle instead of N.
- **Throttled aggregation** — Aggregated metrics (averages, P95) are computed once per batch, not per device.

### Memory

- **Fixed-size history windows** — `METRIC_HISTORY_LENGTH = 60` caps per-device metric history, preventing OOM over long sessions.
- **Alert cap** — Maximum 100 alerts stored; oldest are evicted first.
- **Toast cap** — Maximum 5 simultaneous toast notifications.
- **Device cache in StreamManager** — Local Map avoids redundant store reads during alert threshold checks.

---

## Backpressure Strategy

The `EventBuffer` class implements a producer-consumer pattern with configurable backpressure:

```
Producer (Worker)  →  EventBuffer  →  Consumer (Stores)
      ~1000ms            100ms            batched
      tick rate       flush interval     setState
```

### Configuration

| Parameter         | Default    | Description                                                         |
| ----------------- | ---------- | ------------------------------------------------------------------- |
| `maxBufferSize`   | 5000       | Maximum updates held in buffer before dropping                      |
| `flushIntervalMs` | 100        | How often the buffer flushes to stores (ms)                         |
| `dropStrategy`    | `'oldest'` | Which updates to drop when buffer is full (`'oldest'` / `'newest'`) |

### How It Works

1. **Accumulation** — Worker posts update batches every tick (default 1000ms). Updates are pushed into an internal array.
2. **Monitoring** — On every push, the buffer checks current size against `maxBufferSize`. If exceeded, it drops entries according to the configured strategy and increments a dropped-message counter.
3. **Flushing** — Every `flushIntervalMs`, the buffer drains all accumulated updates to the consumer callback. Between flushes, updates simply accumulate.
4. **Stats reporting** — After each flush, the buffer reports `BackpressureStats`: buffer utilization, total processed, total dropped, and pressure ratio (0–1 scale).
5. **Deduplication** — The `StreamManager` deduplicates updates per device ID before committing to the store, ensuring only the latest state is applied.

### Pressure Visualization

The header displays a real-time pressure bar:

- **Green (0–50%)** — Buffer well within capacity
- **Yellow (50–80%)** — Growing backlog, may need config adjustment
- **Red (80–100%)** — Near capacity, updates being dropped

---

## Tech Stack

| Layer          | Technology              | Version                |
| -------------- | ----------------------- | ---------------------- |
| Framework      | Next.js (App Router)    | 14.2                   |
| Language       | TypeScript (strict)     | 5                      |
| Styling        | Tailwind CSS            | 3.4                    |
| State          | Zustand                 | 5.0                    |
| Virtualization | @tanstack/react-virtual | 3.10                   |
| Charts         | Recharts                | 2.14                   |
| Theming        | next-themes             | 0.4                    |
| Deployment     | Netlify                 | @netlify/plugin-nextjs |

---

## Getting Started

### Prerequisites

- Node.js **20+**
- npm **9+**

### Install & Run

```bash
# Clone the repository
git clone <repo-url>
cd PulseGrid

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Click **Start Simulation** to begin streaming device telemetry.

### Build for Production

```bash
npm run build
npm start
```

---

## Project Structure

```
src/
├── app/
│   ├── globals.css          # CSS variables, theme styles, animations
│   ├── layout.tsx           # Root layout with metadata & providers
│   ├── page.tsx             # Main orchestrator page
│   └── providers.tsx        # ThemeProvider wrapper
├── components/
│   ├── actions/
│   │   └── BulkActions.tsx  # Multi-device action bar
│   ├── alerts/
│   │   ├── AlertFeed.tsx    # Slide-in alert panel
│   │   └── AlertToasts.tsx  # Toast notifications
│   ├── charts/
│   │   ├── AggregatedCharts.tsx  # Status pie, metric bars, perf stats
│   │   ├── MetricChart.tsx       # Detail area chart
│   │   └── Sparkline.tsx         # Inline SVG sparkline
│   ├── dashboard/
│   │   ├── DeviceRow.tsx    # Memoized table row
│   │   ├── DeviceTable.tsx  # Virtualized device table
│   │   ├── MetricsSummary.tsx    # KPI summary cards
│   │   └── StatusBadge.tsx  # Status indicator
│   ├── device-detail/
│   │   └── DeviceDetail.tsx # Device detail slide-in panel
│   ├── filters/
│   │   └── FilterPanel.tsx  # Search, filters, presets
│   ├── layout/
│   │   ├── Header.tsx       # Control bar + stats
│   │   └── Sidebar.tsx      # Navigation sidebar
│   ├── settings/
│   │   └── SettingsModal.tsx     # Simulation config modal
│   └── views/
│       ├── AlertsView.tsx   # Full alerts page
│       └── SettingsView.tsx # Full settings page
├── hooks/
│   ├── useDeviceStream.ts   # Worker lifecycle hook
│   └── useFilteredDevices.ts     # Memoized filter/sort
├── lib/
│   ├── constants.ts         # All configuration constants
│   ├── simulator/
│   │   ├── device-generator.ts        # Seeded PRNG, random walk
│   │   └── device-simulator.worker.ts # Web Worker
│   ├── store/
│   │   ├── alert-store.ts   # Alert & toast state
│   │   ├── device-store.ts  # Device map, history, aggregates
│   │   ├── filter-store.ts  # Filter criteria & presets
│   │   ├── simulation-store.ts   # Simulation config & stats
│   │   └── ui-store.ts      # UI state (selection, panels, views)
│   ├── streaming/
│   │   ├── event-buffer.ts  # Backpressure buffer
│   │   ├── index.ts
│   │   └── stream-manager.ts     # Worker-to-store bridge
│   ├── types/
│   │   └── index.ts         # All TypeScript interfaces
│   └── utils.ts             # Formatting & helper utilities
├── netlify.toml             # Netlify deployment config
└── public/
    └── favicon.svg          # Brand icon
```

---

## Deployment

### Netlify

1. Push the repository to GitHub/GitLab.
2. Connect the repo in [Netlify](https://app.netlify.com).
3. Build settings are auto-detected from `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `.next`
   - **Plugin**: `@netlify/plugin-nextjs`
4. Deploy.

Alternatively, deploy manually:

```bash
npm run build
npx netlify deploy --prod
```

### Environment

No environment variables are required. The entire application is client-side.

---

## Configuration

All tunable constants live in `src/lib/constants.ts`:

| Constant                  | Default                                  | Description                                 |
| ------------------------- | ---------------------------------------- | ------------------------------------------- |
| `DEFAULT_DEVICE_COUNT`    | 500                                      | Initial number of simulated devices         |
| `DEFAULT_UPDATE_INTERVAL` | 1000                                     | Simulation tick interval (ms)               |
| `DEFAULT_ANOMALY_RATE`    | 0.02                                     | Probability a device enters anomalous state |
| `DEFAULT_OFFLINE_RATE`    | 0.01                                     | Probability a device goes offline           |
| `METRIC_HISTORY_LENGTH`   | 60                                       | Max data points per device per metric       |
| `TABLE_ROW_HEIGHT`        | 48                                       | Virtual table row height (px)               |
| `TABLE_OVERSCAN`          | 10                                       | Extra rows rendered outside viewport        |
| `MAX_ALERTS`              | 100                                      | Maximum stored alerts                       |
| `ALERT_THRESHOLDS`        | cpu: 80/90, mem: 85/95, latency: 200/500 | Warning/critical thresholds                 |

These can also be adjusted at runtime via the **Settings** panel in the UI.

---

## License

MIT
