import { z } from "zod";

import type { LiveTranscript } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";
import type { Logger } from "@ovr/observability/schema";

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

export const ServerEventSchema = z.discriminatedUnion("event_type", [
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
  z.object({ event_type: z.literal("step.start") }),
  z.object({ event_type: z.literal("step.stop") }),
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
    error: z
      .object({
        code: z.union([z.string(), z.number()]).optional(),
        message: z.string().optional(),
      })
      .optional(),
  }),
]);

export const MalformedFunctionCallSchema = z.object({
  event_type: z.literal("function_call"),
  call_id: z.string().min(1),
  name: z.string().min(1),
});

export type GeminiLiveServerEvent = z.infer<typeof ServerEventSchema>;

export type GeminiServerEventOf<Type extends GeminiLiveServerEvent["event_type"]> = Extract<
  GeminiLiveServerEvent,
  { event_type: Type }
>;

export type GeminiSignalEventType =
  | "output.audio.start"
  | "output.interrupted"
  | "interaction.requires_reconnection"
  | "interaction.completed"
  | "interaction.cancelled";

export type GeminiEventSummary = {
  characterCount: number;
  validJson: boolean;
  eventType?: string | null;
  fields?: string[];
};

export type GeminiMalformedFunctionCall = {
  callId: string;
  name: string;
};

export type TranscriptBuffer = {
  source: LiveTranscript["source"];
  parts: string[];
};

export type GeminiEventHandlerOptions = {
  events: LiveEvents;
  logger?: Logger;
  pendingToolNames: Map<string, string>;
  isClosed: () => boolean;
  isClosing: () => boolean;
  reconnect: () => void;
  rejectToolCall: (malformedCall: GeminiMalformedFunctionCall) => void;
  finishWithError: (message: string) => void;
  finishClosed: () => void;
};

export type GeminiEventContext = {
  options: GeminiEventHandlerOptions;
  logger: Logger;
  transcripts: Map<string, TranscriptBuffer>;
};
