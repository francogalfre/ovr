import { createGeminiLiveSession } from "@ovr/gemini/live/interactions";
import { createOpenAILiveSession } from "@ovr/openai/live/session";
import type { LiveSession, LiveToolDefinition } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

export type LiveSessionFactoryOptions = {
  provider: Provider;
  apiKey: string;
  language: string;
  systemInstruction: string;
  tools: readonly LiveToolDefinition[];
  logger?: Logger;
  fetch?: typeof fetch;
  createPeerConnection?: () => RTCPeerConnection;
};

export function createLiveSession(options: LiveSessionFactoryOptions): LiveSession {
  if (options.provider === "openai") {
    return createOpenAILiveSession(options);
  }

  return createGeminiLiveSession(options);
}
