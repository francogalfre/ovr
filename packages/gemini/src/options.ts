import type { Logger } from "@ovr/observability/schema";

import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import type { CameraFrames } from "@ovr/gemini/video/schema";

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
