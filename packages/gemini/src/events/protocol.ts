import { z } from "zod";

import type { LiveUsage } from "@ovr/contracts/live/contract";
import { MalformedFunctionCallSchema, ServerEventSchema } from "@ovr/gemini/events/schema";
import type {
  GeminiEventSummary,
  GeminiLiveServerEvent,
  GeminiMalformedFunctionCall,
} from "@ovr/gemini/events/schema";

export function summarizeGeminiLiveServerEvent(data: string): GeminiEventSummary {
  const characterCount = data.length;
  let message: unknown;

  try {
    message = JSON.parse(data);
  } catch {
    return { characterCount, validJson: false };
  }

  const record = z.record(z.string(), z.unknown()).safeParse(message);

  if (!record.success) {
    return { characterCount, validJson: true, fields: [] };
  }

  const fields = Object.keys(record.data).slice(0, 12);
  const parsedEventType = z.string().max(80).safeParse(record.data.event_type);

  return {
    characterCount,
    validJson: true,
    eventType: parsedEventType.success ? parsedEventType.data : null,
    fields,
  };
}

export function readUsageUpdate(
  event: Extract<GeminiLiveServerEvent, { event_type: "usage_update" }>,
): LiveUsage {
  const usage = event.usage ?? event;
  const inputTokens =
    usage.input_tokens ??
    usage.input_tokens_delta ??
    usage.prompt_token_count ??
    usage.promptTokenCount ??
    0;
  const outputTokens =
    usage.output_tokens ??
    usage.output_tokens_delta ??
    usage.response_token_count ??
    usage.responseTokenCount ??
    0;

  return {
    inputTokens,
    outputTokens,
    totalTokens:
      usage.total_tokens ??
      usage.total_token_count ??
      usage.totalTokenCount ??
      inputTokens + outputTokens,
    activeSeconds: null,
  };
}

export function parseGeminiLiveServerEvent(data: string): GeminiLiveServerEvent | null {
  let message: unknown;

  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }

  const parsed = ServerEventSchema.safeParse(message);

  return parsed.success ? parsed.data : null;
}

export function readMalformedFunctionCall(data: string): GeminiMalformedFunctionCall | null {
  let message: unknown;

  try {
    message = JSON.parse(data);
  } catch {
    return null;
  }

  const parsed = MalformedFunctionCallSchema.safeParse(message);
  if (!parsed.success) {
    return null;
  }

  return { callId: parsed.data.call_id, name: parsed.data.name };
}
