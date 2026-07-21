import type { Ticket, TicketChannel } from "./ticket";

/** A single unprocessed log line as it arrives from the (simulated) source. */
export interface RawLogEvent {
  id: string;
  rawText: string;
  channel: TicketChannel;
  emittedAt: number;
}

/** Alias to domain Ticket for the stream and worker pipeline context. */
export type ParsedTicket = Ticket;

/** Tunable knobs for the mock stream producer — see engine/stream/mockProducer.ts */
export interface StreamProducerConfig {
  /** Average gap between emissions, before jitter. */
  avgIntervalMs: number;
  /** Random +/- jitter applied to avgIntervalMs. */
  jitterMs: number;
  /** Whether the producer occasionally emits a cluster of events at once. */
  burstMode: boolean;
  /** Number of events emitted in a single burst. */
  burstSize: number;
  /** 0–1 chance that any given tick produces a burst instead of a single event. */
  burstProbability: number;
}

export const DEFAULT_STREAM_CONFIG: StreamProducerConfig = {
  avgIntervalMs: 1200,
  jitterMs: 600,
  burstMode: true,
  burstSize: 8,
  burstProbability: 0.12,
};

/** Request payload sent to the parsing Web Worker. */
export interface WorkerRequest {
  type: "PARSE_BATCH";
  payload: RawLogEvent[];
}

/** Response payload received from the parsing Web Worker. */
export interface WorkerResponse {
  type: "PARSED_BATCH";
  payload: ParsedTicket[];
}
