import type { LiveSession, LiveToolDefinition } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import { createGeminiLiveSession } from "@ovr/gemini/controllers/session";
import type { Logger } from "@ovr/observability/schema";
import { createOpenAILiveSession } from "@ovr/openai/controllers/session";

export type LiveSessionFactoryOptions = {
  provider: Provider;
  apiKey: string;
  language: string;
  systemInstruction: string;
  backendInstruction: string;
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
