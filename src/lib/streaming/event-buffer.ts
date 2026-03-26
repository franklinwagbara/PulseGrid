/**
 * Event Buffer with Backpressure Control
 *
 * Implements a buffered event processing system that:
 * 1. Collects incoming events into a buffer
 * 2. Flushes at controlled intervals (prevents UI thrashing)
 * 3. Drops stale data when buffer exceeds capacity
 * 4. Tracks pressure metrics for monitoring
 */

import type { BackpressureConfig, BackpressureStats } from "@/lib/types";

export class EventBuffer<T> {
  private buffer: T[] = [];
  private config: BackpressureConfig;
  private onFlush: (items: T[]) => void;
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private stats: BackpressureStats;
  private onStatsUpdate?: (stats: BackpressureStats) => void;
  private lastFlushTime = 0;

  constructor(
    config: BackpressureConfig,
    onFlush: (items: T[]) => void,
    onStatsUpdate?: (stats: BackpressureStats) => void,
  ) {
    this.config = config;
    this.onFlush = onFlush;
    this.onStatsUpdate = onStatsUpdate;
    this.stats = {
      bufferSize: 0,
      maxBufferSize: config.maxBufferSize,
      droppedMessages: 0,
      processedMessages: 0,
      flushRate: 0,
      pressure: 0,
    };
  }

  /**
   * Start the flush timer
   */
  start(): void {
    if (this.flushTimer) return;
    this.lastFlushTime = performance.now();
    this.flushTimer = setInterval(
      () => this.flush(),
      this.config.flushIntervalMs,
    );
  }

  /**
   * Stop the flush timer
   */
  stop(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Push a single event into the buffer
   */
  push(item: T): void {
    if (this.buffer.length >= this.config.maxBufferSize) {
      this.applyBackpressure();
    }
    this.buffer.push(item);
    this.updatePressure();
  }

  /**
   * Push multiple events into the buffer
   */
  pushBatch(items: T[]): void {
    const available = this.config.maxBufferSize - this.buffer.length;

    if (items.length <= available) {
      this.buffer.push(...items);
    } else {
      // Apply backpressure: drop based on strategy
      if (this.config.dropStrategy === "oldest") {
        // Drop oldest items from buffer to make room
        const toDrop = items.length - available;
        if (toDrop > 0) {
          this.buffer.splice(0, toDrop);
          this.stats.droppedMessages += toDrop;
        }
        this.buffer.push(...items);
      } else {
        // Drop newest incoming items
        const toKeep = items.slice(0, available);
        this.stats.droppedMessages += items.length - available;
        this.buffer.push(...toKeep);
      }
    }
    this.updatePressure();
  }

  /**
   * Manually flush the buffer
   */
  flush(): void {
    if (this.buffer.length === 0) return;

    const items = this.buffer;
    this.buffer = [];

    this.stats.processedMessages += items.length;

    const now = performance.now();
    const elapsed = now - this.lastFlushTime;
    this.stats.flushRate = elapsed > 0 ? (items.length / elapsed) * 1000 : 0;
    this.lastFlushTime = now;

    this.onFlush(items);
    this.updatePressure();

    if (this.onStatsUpdate) {
      this.onStatsUpdate({ ...this.stats });
    }
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<BackpressureConfig>): void {
    this.config = { ...this.config, ...config };
    this.stats.maxBufferSize = this.config.maxBufferSize;

    // Restart timer if interval changed
    if (config.flushIntervalMs !== undefined && this.flushTimer) {
      this.stop();
      this.start();
    }
  }

  /**
   * Get current stats
   */
  getStats(): BackpressureStats {
    return { ...this.stats, bufferSize: this.buffer.length };
  }

  /**
   * Clear the buffer
   */
  clear(): void {
    this.buffer = [];
    this.updatePressure();
  }

  /**
   * Destroy the buffer
   */
  destroy(): void {
    this.stop();
    this.clear();
  }

  // ─── Private ──────────────────────────────────────────────────────────────

  private applyBackpressure(): void {
    if (this.config.dropStrategy === "oldest") {
      const toDrop = Math.ceil(this.buffer.length * 0.2); // Drop 20% oldest
      this.buffer.splice(0, toDrop);
      this.stats.droppedMessages += toDrop;
    }
  }

  private updatePressure(): void {
    this.stats.bufferSize = this.buffer.length;
    this.stats.pressure = this.buffer.length / this.config.maxBufferSize;
  }
}
