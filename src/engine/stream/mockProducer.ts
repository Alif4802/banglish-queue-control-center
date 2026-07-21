import type { RawLogEvent, StreamProducerConfig } from "../../types/stream";
import { DEFAULT_STREAM_CONFIG } from "../../types/stream";
import corpusData from "../../data/mock-logs/banglish-corpus.json";

interface CorpusEntry {
  rawText: string;
  channel: "chat" | "sms" | "email";
}

export class MockProducer {
  private config: StreamProducerConfig;
  private onEmitCallback: ((event: RawLogEvent) => void) | null = null;
  private timeoutId: NodeJS.Timeout | null = null;
  private idCounter = 0;
  private running = false;
  private corpus: CorpusEntry[];

  constructor(config: Partial<StreamProducerConfig> = {}) {
    this.config = { ...DEFAULT_STREAM_CONFIG, ...config };
    this.corpus = corpusData as CorpusEntry[];
  }

  /** Start the event stream. */
  public start(onEmit: (event: RawLogEvent) => void): void {
    if (this.running) return;
    this.running = true;
    this.onEmitCallback = onEmit;
    this.scheduleNextTick();
  }

  /** Pause emission (retains the current event ID count). */
  public pause(): void {
    this.running = false;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  /** Stop emission and reset counter. */
  public stop(): void {
    this.pause();
    this.idCounter = 0;
    this.onEmitCallback = null;
  }

  /** Dynamically adjust producer settings. */
  public setConfig(config: Partial<StreamProducerConfig>): void {
    this.config = { ...this.config, ...config };
    // If running, reschedule next tick to apply new timing immediately
    if (this.running) {
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      this.scheduleNextTick();
    }
  }

  /** Read current configuration. */
  public getConfig(): StreamProducerConfig {
    return { ...this.config };
  }

  /** Returns whether the producer is active. */
  public isRunning(): boolean {
    return this.running;
  }

  /** Schedules the next event generation tick with random jitter. */
  private scheduleNextTick(): void {
    if (!this.running) return;

    // Calculate delay with jitter: avgIntervalMs +/- [0, jitterMs]
    const jitter = (Math.random() * 2 - 1) * this.config.jitterMs;
    const delay = Math.max(50, this.config.avgIntervalMs + jitter);

    this.timeoutId = setTimeout(() => {
      this.tick();
      this.scheduleNextTick();
    }, delay);
  }

  /** Generate and emit events (either a single event or a burst). */
  private tick(): void {
    if (!this.running || !this.onEmitCallback) return;

    const isBurst =
      this.config.burstMode && Math.random() < this.config.burstProbability;

    const count = isBurst ? this.config.burstSize : 1;
    const baseTime = Date.now();

    for (let i = 0; i < count; i++) {
      const entry = this.getRandomCorpusEntry();
      this.idCounter++;
      const event: RawLogEvent = {
        id: `evt-${baseTime}-${this.idCounter}-${i}`,
        rawText: entry.rawText,
        channel: entry.channel,
        emittedAt: baseTime + i, // offset by 1ms to preserve unique timestamps in the batch
      };
      this.onEmitCallback(event);
    }
  }

  /** Helper to fetch a random corpus entry. */
  private getRandomCorpusEntry(): CorpusEntry {
    if (this.corpus.length === 0) {
      return { rawText: "bhai amar delivery koi?", channel: "chat" };
    }
    const index = Math.floor(Math.random() * this.corpus.length);
    return this.corpus[index];
  }
}
