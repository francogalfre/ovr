import type { JsonObject, LiveToolOutput } from "@ovr/contracts/live/contract";

export function buildToolOutputEvent(callId: string, output: LiveToolOutput): JsonObject {
  return {
    type: "response.item.create",
    event_id: crypto.randomUUID(),
    item: { type: "function_call_output", call_id: callId, output: JSON.stringify(output) },
  };
}

export function buildContinuationEvent(): JsonObject {
  return { type: "response.create", event_id: crypto.randomUUID() };
}
