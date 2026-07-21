import type { RawLogEvent } from "../../types/stream";

export interface StreamBufferOptions {
  /** Maximum number of raw logs allowed in queue before dropping oldest events. */
  maxDepth?: number;
  /** Flush aggregation interval in milliseconds. If set to 0, uses requestAnimationFrame. */
  flushIntervalMs?: number;
}

export class StreamBuffer {
  private queue: RawLogEvent[] = [];
  private maxDepth: number;
  private flushIntervalMs: number;
  private onFlushCallback: ((batch: RawLogEvent[]) => void) | null = null;
  private onOverflowCallback: ((droppedCount: number) => void) | null = null;
  private running = false;
  private timerId: number | NodeJS.Timeout | null = null;
  private totalDropped = 0;

  constructor(options: StreamBufferOptions = {}) {
    this.maxDepth = options.maxDepth ?? 500;
    this.flushIntervalMs = options.flushIntervalMs ?? 150;
  }

  /** Ingest an incoming event into the buffer queue, applying backpressure constraints if needed. */
  public ingest(event: RawLogEvent): void {
    if (this.queue.length >= this.maxDepth) {
      // Discard oldest event (front of queue) to make room
      this.queue.shift();
      this.totalDropped++;
      if (this.onOverflowCallback) {
        this.onOverflowCallback(1);
      }
    }
    this.queue.push(event);
  }

  /** Start the buffer flushing loop. */
  public start(
    onFlush: (batch: RawLogEvent[]) => void,
    onOverflow?: (droppedCount: number) => void
  ): void {
    if (this.running) return;
    this.running = true;
    this.onFlushCallback = onFlush;
    if (onOverflow) {
      this.onOverflowCallback = onOverflow;
    }

    const tick = () => {
      if (!this.running) return;
      this.flush();
      this.scheduleNextTick(tick);
    };

    this.scheduleNextTick(tick);
  }

  /** Stop the flushing loop. */
  public stop(): void {
    this.running = false;
    this.clearTimer();
    this.onFlushCallback = null;
    this.onOverflowCallback = null;
  }

  /** Instantly flushes the accumulated queue batch to the callback. */
  public flush(): void {
    if (this.queue.length === 0) return;
    const batch = [...this.queue];
    this.queue = [];
    if (this.onFlushCallback) {
      this.onFlushCallback(batch);
    }
  }

  /** Empty the current buffer. */
  public clear(): void {
    this.queue = [];
    this.totalDropped = 0;
  }

  /** Get number of events currently waiting in the buffer. */
  public getQueueDepth(): number {
    return this.queue.length;
  }

  /** Get total count of dropped events due to buffer overflow. */
  public getTotalDropped(): number {
    return this.totalDropped;
  }

  private scheduleNextTick(tick: () => void): void {
    this.clearTimer();
    
    const useRAF =
      this.flushIntervalMs === 0 && typeof requestAnimationFrame !== "undefined";

    if (useRAF) {
      this.timerId = requestAnimationFrame(tick);
    } else {
      const interval = this.flushIntervalMs === 0 ? 16 : this.flushIntervalMs;
      this.timerId = setTimeout(tick, interval);
    }
  }

  private clearTimer(): void {
    if (this.timerId !== null) {
      const useRAF =
        this.flushIntervalMs === 0 && typeof requestAnimationFrame !== "undefined";

      if (useRAF) {
        cancelAnimationFrame(this.timerId as number);
      } else {
        clearTimeout(this.timerId as NodeJS.Timeout);
      }
      this.timerId = null;
    }
  }
}
