import { z } from "zod";

import type {
  LiveToolCall,
  LiveToolDefinition,
  LiveToolOutput,
  LiveTranscript,
  LiveUsage,
} from "@ovr/contracts/live/contract";
import type { GeminiAudioFactory } from "@ovr/gemini/live/audio/schema";
import type { CameraFramesFactory } from "@ovr/gemini/live/video/schema";

const GeminiTranscriptionSchema = z.object({
  text: z.string(),
});

const GeminiInlineDataSchema = z.object({
  data: z.string(),
  mimeType: z.string().optional(),
});

const GeminiPartSchema = z.object({
  inlineData: GeminiInlineDataSchema.optional(),
  text: z.string().optional(),
  thought: z.boolean().optional(),
});

const GeminiContentSchema = z.object({
  role: z.string().optional(),
  parts: z.array(GeminiPartSchema).optional(),
});

const GeminiServerContentSchema = z.object({
  modelTurn: GeminiContentSchema.optional(),
  turnComplete: z.boolean().optional(),
  interrupted: z.boolean().optional(),
  generationComplete: z.boolean().optional(),
  inputTranscription: GeminiTranscriptionSchema.optional(),
  outputTranscription: GeminiTranscriptionSchema.optional(),
});

const GeminiFunctionCallSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  args: z.record(z.string(), z.json()).default({}),
});

const GeminiUsageMetadataSchema = z.object({
  promptTokenCount: z.number().int().nonnegative().optional(),
  responseTokenCount: z.number().int().nonnegative().optional(),
  totalTokenCount: z.number().int().nonnegative().optional(),
});

export const GeminiServerMessageSchema = z.object({
  setupComplete: z.object({}).optional(),
  serverContent: GeminiServerContentSchema.optional(),
  toolCall: z
    .object({
      functionCalls: z.array(GeminiFunctionCallSchema).default([]),
    })
    .optional(),
  toolCallCancellation: z
    .object({
      ids: z.array(z.string()).default([]),
    })
    .optional(),
  usageMetadata: GeminiUsageMetadataSchema.optional(),
  goAway: z.object({ timeLeft: z.string().optional() }).optional(),
});

export type GeminiFunctionCall = z.infer<typeof GeminiFunctionCallSchema>;

export type GeminiUsageMetadata = z.infer<typeof GeminiUsageMetadataSchema>;

export type GeminiServerMessage = z.infer<typeof GeminiServerMessageSchema>;

export type GeminiEvent =
  | { type: "audio"; data: string }
  | { type: "transcript"; transcript: LiveTranscript }
  | { type: "toolCall"; toolCall: LiveToolCall }
  | { type: "toolCallCancellation"; callIds: string[] }
  | { type: "interrupted" }
  | { type: "usage"; usage: LiveUsage };

export type GeminiEventSink = {
  audio: (data: string) => void;
  transcript: (transcript: LiveTranscript) => void;
  toolCall: (toolCall: LiveToolCall) => void;
  toolCallCancellation: (callIds: string[]) => void;
  interrupted: () => void;
  usage: (usage: LiveUsage) => void;
};

export type GeminiRuntimeOptions = {
  createAudio: GeminiAudioFactory;
  createVideo: CameraFramesFactory;
};

export type GeminiRuntimeCallbacks = {
  onAudioChunk: (base64Pcm: string) => void;
  onVideoFrame: (base64Jpeg: string) => void;
  onSpeakingStarted: () => void;
  onSpeakingStopped: () => void;
};

export type GeminiRuntime = {
  start: (
    microphone: MediaStreamTrack,
    camera: MediaStreamTrack | null,
    callbacks: GeminiRuntimeCallbacks,
  ) => Promise<void>;
  setCamera: (track: MediaStreamTrack | null) => void;
  play: (base64Pcm: string) => void;
  clear: () => void;
  stop: () => void;
};

export type GeminiClientCallbacks = {
  onMessage: (message: GeminiServerMessage) => void;
  onError: (message: string) => void;
  onClose: (code: number, reason: string) => void;
};

export type GeminiConnectParameters = {
  model: string;
  systemInstruction: string;
  tools: readonly LiveToolDefinition[];
  callbacks: GeminiClientCallbacks;
};

export type GeminiSession = {
  sendAudio: (base64Pcm: string) => void;
  sendVideo: (base64Jpeg: string) => void;
  sendContext: (text: string) => void;
  respondToTool: (callId: string, name: string, output: LiveToolOutput) => void;
  close: () => void;
};

export type GeminiClient = {
  connect: (parameters: GeminiConnectParameters) => Promise<GeminiSession>;
};

export type GeminiSessionOptions = {
  apiKey: string;
  tools: readonly LiveToolDefinition[];
  model?: string;
  createClient?: (apiKey: string) => GeminiClient;
  createAudio?: GeminiAudioFactory;
  createVideo?: CameraFramesFactory;
};
