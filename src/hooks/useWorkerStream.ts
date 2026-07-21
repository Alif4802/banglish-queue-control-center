import { useEffect, useRef, useCallback } from "react";
import { useQueueStore } from "../store/useQueueStore";
import { MockProducer } from "../engine/stream/mockProducer";
import { StreamBuffer } from "../engine/stream/streamBuffer";
import type { Ticket } from "../types/ticket";
import type { StreamProducerConfig, WorkerResponse } from "../types/stream";

export function useWorkerStream() {
  const workerRef = useRef<Worker | null>(null);
  const bufferRef = useRef<StreamBuffer | null>(null);
  const producerRef = useRef<MockProducer | null>(null);
  
  const holdingQueueRef = useRef<Ticket[]>([]);
  const logsCountInLastSecRef = useRef<number>(0);

  const isPaused = useQueueStore((s) => s.isPaused);
  const isHovered = useQueueStore((s) => s.isHovered);
  const addLogBatch = useQueueStore((s) => s.addLogBatch);
  const setThroughput = useQueueStore((s) => s.setThroughput);

  // Initialize stream mechanics on mount
  useEffect(() => {
    // 1. Dedicated Web Worker
    workerRef.current = new Worker(
      new URL("../engine/parser/parser.worker.ts", import.meta.url),
      { type: "module" }
    );

    // 2. Stream Ingestion Buffer (flushes every 150ms)
    bufferRef.current = new StreamBuffer({ flushIntervalMs: 150 });

    // 3. Mock Producer
    producerRef.current = new MockProducer();

    // Listen to worker messages
    workerRef.current.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const { type, payload } = event.data;
      if (type === "PARSED_BATCH") {
        const currentPaused = useQueueStore.getState().isPaused;
        const currentHovered = useQueueStore.getState().isHovered;

        if (currentPaused || currentHovered) {
          // Push items into a temporary holding queue so we don't lose data
          holdingQueueRef.current.push(...payload);
        } else {
          addLogBatch(payload);
        }
      }
    };

    // Start stream buffer
    bufferRef.current.start((batch) => {
      workerRef.current?.postMessage({
        type: "PARSE_BATCH",
        payload: batch,
      });
    });

    // Start logs generator loop
    producerRef.current.start((event) => {
      bufferRef.current?.ingest(event);
      logsCountInLastSecRef.current++;
    });

    // Cleanup on unmount to prevent zombie worker threads and infinite loops
    return () => {
      producerRef.current?.stop();
      bufferRef.current?.stop();
      workerRef.current?.terminate();
      workerRef.current = null;
      bufferRef.current = null;
      producerRef.current = null;
    };
  }, [addLogBatch]);

  // Handle active status (play/pause the generator based on manual controls)
  useEffect(() => {
    const producer = producerRef.current;
    if (!producer) return;

    if (isPaused) {
      producer.pause();
    } else {
      if (!producer.isRunning()) {
        producer.start((event) => {
          bufferRef.current?.ingest(event);
          logsCountInLastSecRef.current++;
        });
      }
    }
  }, [isPaused]);

  // Flush holding queue when resuming (unpausing and unhovering)
  useEffect(() => {
    const isStreamingActive = !isPaused && !isHovered;
    if (isStreamingActive && holdingQueueRef.current.length > 0) {
      addLogBatch(holdingQueueRef.current);
      holdingQueueRef.current = [];
    }
  }, [isPaused, isHovered, addLogBatch]);

  // Live throughput calculations (ticks every 1s)
  useEffect(() => {
    const intervalId = setInterval(() => {
      const throughput = logsCountInLastSecRef.current;
      logsCountInLastSecRef.current = 0;
      setThroughput(throughput);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [setThroughput]);

  /** Set stream configuration parameters. */
  const setConfig = useCallback((config: Partial<StreamProducerConfig>) => {
    producerRef.current?.setConfig(config);
  }, []);

  /** Read current stream configuration. */
  const getConfig = useCallback((): StreamProducerConfig | null => {
    return producerRef.current ? producerRef.current.getConfig() : null;
  }, []);

  return {
    setConfig,
    getConfig,
  };
}
