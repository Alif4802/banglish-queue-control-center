/**
 * Pipeline composer — chains Stages A→D into one pure function.
 *
 * This is what both the main-thread synchronous fallback and the Web
 * Worker (engine/parser/parser.worker.ts) call. Keeping it isolated here
 * means the worker file stays a thin message-passing wrapper.
 */
import { normalize } from "./normalize";
import { resolveTokens } from "./phoneticMap";
import { classifyIntent } from "./intentClassifier";
import { computeUrgencySignals, deriveUrgency } from "./tagAssign";
import type { Ticket, TicketChannel } from "@domain/ticket";

export interface ParseInput {
  id: string;
  rawText: string;
  channel: TicketChannel;
  emittedAt: number;
}

export function parseRawEvent(input: ParseInput): Ticket {
  const normalized = normalize(input.rawText);
  const resolutions = resolveTokens(normalized.tokens);
  const canonicalTokens = resolutions.map((r) => r.canonical);

  const classification = classifyIntent(canonicalTokens);
  const urgencySignals = computeUrgencySignals(input.rawText);
  const urgency = deriveUrgency(urgencySignals);

  return {
    id: input.id,
    rawText: input.rawText,
    normalizedText: normalized.cleaned,
    channel: input.channel,
    status: "open",
    createdAt: input.emittedAt,
    updatedAt: input.emittedAt,
    meta: {
      theme: classification.theme,
      confidence: classification.confidence,
      urgency,
      canonicalTokens,
      matchedKeywords: classification.matchedKeywords,
      themeScores: classification.themeScores,
    },
  };
}

/**
 * Batch entrypoint — this is the shape the stream buffer actually calls
 * (see engine/stream/streamBuffer.ts), since events are always flushed in
 * batches, never one at a time, to keep worker message-passing overhead low.
 */
export function parseBatch(inputs: ParseInput[]): Ticket[] {
  return inputs.map(parseRawEvent);
}
