import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { MockProducer } from "@engine/stream/mockProducer";
import { StreamBuffer } from "@engine/stream/streamBuffer";
import type { RawLogEvent } from "@domain/stream";

describe("MockProducer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should initialize with default config", () => {
    const producer = new MockProducer();
    const config = producer.getConfig();
    expect(config.avgIntervalMs).toBe(1200);
    expect(config.jitterMs).toBe(600);
    expect(producer.isRunning()).toBe(false);
  });

  it("should respect play, pause, and stop controls", () => {
    const producer = new MockProducer({ avgIntervalMs: 500, jitterMs: 0, burstMode: false });
    const emitted: RawLogEvent[] = [];
    const callback = (event: RawLogEvent) => emitted.push(event);

    producer.start(callback);
    expect(producer.isRunning()).toBe(true);

    vi.advanceTimersByTime(501);
    expect(emitted.length).toBe(1);

    producer.pause();
    expect(producer.isRunning()).toBe(false);

    vi.advanceTimersByTime(1000);
    expect(emitted.length).toBe(1);

    producer.start(callback);
    expect(producer.isRunning()).toBe(true);
    vi.advanceTimersByTime(501);
    expect(emitted.length).toBe(2);

    producer.stop();
    expect(producer.isRunning()).toBe(false);
  });

  it("should support dynamic config updates", () => {
    const producer = new MockProducer({ avgIntervalMs: 1000, jitterMs: 0 });
    expect(producer.getConfig().avgIntervalMs).toBe(1000);

    producer.setConfig({ avgIntervalMs: 200 });
    expect(producer.getConfig().avgIntervalMs).toBe(200);
  });

  it("should support burst mode emissions", () => {
    const producer = new MockProducer({
      avgIntervalMs: 500,
      jitterMs: 0,
      burstMode: true,
      burstSize: 5,
      burstProbability: 1.0, // force burst on every tick
    });

    const emitted: RawLogEvent[] = [];
    producer.start((event) => emitted.push(event));

    vi.advanceTimersByTime(501);
    expect(emitted.length).toBe(5);
    producer.stop();
  });
});

describe("StreamBuffer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should queue ingested events and flush them in batches", () => {
    const buffer = new StreamBuffer({ flushIntervalMs: 100 });
    const flushedBatches: RawLogEvent[][] = [];

    buffer.start((batch) => flushedBatches.push(batch));

    const mockEvent1: RawLogEvent = { id: "1", rawText: "test1", channel: "chat", emittedAt: 123 };
    const mockEvent2: RawLogEvent = { id: "2", rawText: "test2", channel: "sms", emittedAt: 124 };

    buffer.ingest(mockEvent1);
    buffer.ingest(mockEvent2);

    expect(buffer.getQueueDepth()).toBe(2);
    expect(flushedBatches.length).toBe(0);

    // advance past flushInterval
    vi.advanceTimersByTime(101);

    expect(buffer.getQueueDepth()).toBe(0);
    expect(flushedBatches.length).toBe(1);
    expect(flushedBatches[0]).toEqual([mockEvent1, mockEvent2]);

    buffer.stop();
  });

  it("should apply backpressure and drop oldest events when maxDepth is reached", () => {
    const buffer = new StreamBuffer({ maxDepth: 3, flushIntervalMs: 100 });
    let overflowCount = 0;

    buffer.start(
      () => {},
      (dropped) => {
        overflowCount += dropped;
      }
    );

    const ev1 = { id: "1", rawText: "a", channel: "chat", emittedAt: 1 } as RawLogEvent;
    const ev2 = { id: "2", rawText: "b", channel: "chat", emittedAt: 2 } as RawLogEvent;
    const ev3 = { id: "3", rawText: "c", channel: "chat", emittedAt: 3 } as RawLogEvent;
    const ev4 = { id: "4", rawText: "d", channel: "chat", emittedAt: 4 } as RawLogEvent;

    buffer.ingest(ev1);
    buffer.ingest(ev2);
    buffer.ingest(ev3);

    expect(buffer.getQueueDepth()).toBe(3);
    expect(overflowCount).toBe(0);

    // this ingest should drop ev1
    buffer.ingest(ev4);
    expect(buffer.getQueueDepth()).toBe(3);
    expect(overflowCount).toBe(1);
    expect(buffer.getTotalDropped()).toBe(1);

    // flush and check content
    const flushed: RawLogEvent[][] = [];
    buffer.stop();
    buffer.start((batch) => flushed.push(batch));
    buffer.flush();

    expect(flushed[0]).toEqual([ev2, ev3, ev4]);
    buffer.stop();
  });
});
