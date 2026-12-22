import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { Logger } from "@ovr/observability/schema";

import type { CreateAudioLevelMeter } from "@ovr/openai/peer/schema";

export type OpenAILiveSessionOptions = {
  apiKey: string;
  provider?: Provider;
  language: string;
  systemInstruction: string;
  backendInstruction: string;
  tools: readonly LiveToolDefinition[];
  logger?: Logger;
  model?: string;
  fetch?: typeof fetch;
  createPeerConnection?: () => RTCPeerConnection;
  createAudioLevelMeter?: CreateAudioLevelMeter;
  startTimeoutInMilliseconds?: number;
  closeTimeoutInMilliseconds?: number;
};
