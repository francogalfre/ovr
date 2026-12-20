import type { Provider } from "@ovr/contracts/provider/schema";
import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";

export type OpenAIInteractionsOptions = {
  apiKey: string;
  provider?: Provider;
  language: string;
  systemInstruction: string;
  tools: readonly LiveToolDefinition[];
  logger?: Logger;
  model?: string;
  fetch?: typeof fetch;
  createPeerConnection?: () => RTCPeerConnection;
};
