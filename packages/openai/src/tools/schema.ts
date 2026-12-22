import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";

export type PendingResponse = {
  pendingCallIds: Set<string>;
  isFinished: boolean;
};

export type PendingToolCalls = {
  startResponse: (delegationId: string, responseId: string) => void;
  addCall: (delegationId: string, callId: string) => void;
  finishResponse: (responseId: string) => void;
  dropResponse: (responseId: string) => void;
  hasCall: (callId: string) => boolean;
  resolveCall: (callId: string) => void;
};

export type ToolCollection = {
  toolCalls: PendingToolCalls;
  respond: (callId: string, output: LiveToolOutput) => void;
  emit: (toolCall: LiveToolCall) => void;
  logger: Logger;
};
