import { parseBatch } from "./pipeline";
import type { WorkerRequest, WorkerResponse } from "../../types/stream";

interface CustomWorkerGlobalScope {
  onmessage: ((ev: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse): void;
}

const ctx = self as unknown as CustomWorkerGlobalScope;

ctx.onmessage = (event: MessageEvent<WorkerRequest>): void => {
  const { type, payload } = event.data;

  if (type === "PARSE_BATCH") {
    try {
      const tickets = parseBatch(payload);
      ctx.postMessage({
        type: "PARSED_BATCH",
        payload: tickets,
      });
    } catch (error) {
      console.error("Failed to parse batch in web worker:", error);
    }
  }
};
