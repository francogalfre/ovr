import { z } from "zod";

import type { Logger } from "@ovr/observability/schema";

import type { JsonObject, LiveToolDefinition, LiveUsage } from "@ovr/contracts/live/contract";
import type { CameraFrames } from "@ovr/gemini/live/video/schema";
import { GEMINI_LIVE_MODEL, GEMINI_LIVE_THINKING_LEVEL } from "@ovr/gemini/live/limits";

const JsonObjectSchema = z.record(z.string(), z.json());
const UsageValuesSchema = z
  .object({
    input_tokens: z.number().optional(),
    output_tokens: z.number().optional(),
    total_tokens: z.number().optional(),
    input_tokens_delta: z.number().optional(),
    output_tokens_delta: z.number().optional(),
    prompt_token_count: z.number().optional(),
    response_token_count: z.number().optional(),
    total_token_count: z.number().optional(),
    promptTokenCount: z.number().optional(),
    responseTokenCount: z.number().optional(),
    totalTokenCount: z.number().optional(),
  })
  .passthrough();

const ServerEventSchema = z.discriminatedUnion("event_type", [
  z.object({ event_type: z.literal("interaction.connected") }),
  z.object({
    event_type: z.literal("output.transcript.start"),
    transcript_id: z.string(),
    source: z.enum(["user", "model"]).optional(),
  }),
  z.object({
    event_type: z.literal("output.transcript.delta"),
    transcript_id: z.string(),
    transcription_type: z.string().optional(),
    text: z.string().optional(),
  }),
  z.object({
    event_type: z.literal("output.transcript.stop"),
    transcript_id: z.string(),
  }),
  z.object({ event_type: z.literal("output.audio.start") }),
  z.object({ event_type: z.literal("output.audio.stop") }),
  z.object({ event_type: z.literal("output.interrupted") }),
  z.object({
    event_type: z.literal("function_call"),
    call_id: z.string().min(1),
    name: z.string().min(1),
    arguments: JsonObjectSchema.default({}),
  }),
  z.object({ event_type: z.literal("interaction.requires_reconnection") }),
  z.object({
    event_type: z.literal("interaction.status_update"),
    status: z.string(),
  }),
  z.object({ event_type: z.literal("interaction.completed") }),
  z.object({ event_type: z.literal("interaction.cancelled") }),
  z.object({
    event_type: z.literal("usage_update"),
    usage: UsageValuesSchema.optional(),
    input_tokens: z.number().optional(),
    output_tokens: z.number().optional(),
    total_tokens: z.number().optional(),
    input_tokens_delta: z.number().optional(),
    output_tokens_delta: z.number().optional(),
    prompt_token_count: z.number().optional(),
    response_token_count: z.number().optional(),
    total_token_count: z.number().optional(),
    promptTokenCount: z.number().optional(),
    responseTokenCount: z.number().optional(),
    totalTokenCount: z.number().optional(),
  }),
  z.object({
    event_type: z.literal("error"),
    error: z.object({ message: z.string().optional() }).optional(),
  }),
]);

const MalformedFunctionCallSchema = z.object({
  event_type: z.literal("function_call"),
  call_id: z.string().min(1),
  name: z.string().min(1),
});

export type GeminiLiveServerEvent = z.infer<typeof ServerEventSchema>;

export function summarizeGeminiLiveServerEvent(data: string) {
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

export type GeminiMalformedFunctionCall = {
  callId: string;
  name: string;
};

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

export type GeminiInteractionsOptions = {
  apiKey: string;
  language: string;
  systemInstruction: string;
  tools: readonly LiveToolDefinition[];
  logger?: Logger;
  model?: string;
  fetch?: typeof fetch;
  createPeerConnection?: () => RTCPeerConnection;
  createVideoFrames?: (callbacks: { onFrame: (jpegBase64: string) => void }) => CameraFrames;
};

export function buildGeminiLiveInteractionRequest(options: GeminiInteractionsOptions): JsonObject {
  return {
    model: options.model ?? GEMINI_LIVE_MODEL,
    store: false,
    system_instruction: options.systemInstruction,
    tools: options.tools.map((tool) => ({
      type: "function",
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    })),
    generation_config: {
      thinking_level: GEMINI_LIVE_THINKING_LEVEL,
      speech_config: [{ voice: "Fola", language: options.language }],
    },
  };
}
