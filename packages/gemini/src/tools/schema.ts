import type { JsonObject, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";

export type GeminiToolResultsOptions = {
  sendEvent: (event: JsonObject, queueWhenUnavailable?: boolean) => boolean;
  pendingToolNames: Map<string, string>;
  getIsClosed: () => boolean;
  getIsClosing: () => boolean;
  logger: Logger;
};

export type GeminiToolResult = {
  callId: string;
  name: string;
  output: LiveToolOutput;
};

export type GeminiToolResults = {
  sendToolResult: (callId: string, name: string, output: LiveToolOutput) => boolean;
  respondToTool: (callId: string, output: LiveToolOutput) => void;
  addContext: (text: string) => void;
};
