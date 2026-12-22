import type { PendingResponse, PendingToolCalls } from "@ovr/openai/tools/schema";

export function createPendingToolCalls(requestContinuation: () => void): PendingToolCalls {
  const currentResponseIds = new Map<string, string>();
  const responses = new Map<string, PendingResponse>();
  const responseIdsByCall = new Map<string, string>();

  function continueWhenReady(responseId: string): void {
    const response = responses.get(responseId);

    if (response === undefined || !response.isFinished || response.pendingCallIds.size > 0) {
      return;
    }

    responses.delete(responseId);
    requestContinuation();
  }

  function addCall(delegationId: string, callId: string): void {
    const currentResponseId = currentResponseIds.get(delegationId);
    const responseId = currentResponseId ?? delegationId;
    const response = responses.get(responseId) ?? {
      pendingCallIds: new Set<string>(),
      isFinished: currentResponseId === undefined,
    };

    response.pendingCallIds.add(callId);
    responses.set(responseId, response);
    responseIdsByCall.set(callId, responseId);
  }

  return {
    startResponse(delegationId, responseId) {
      currentResponseIds.set(delegationId, responseId);
    },
    addCall,
    finishResponse(responseId) {
      const response = responses.get(responseId);

      if (response !== undefined) {
        response.isFinished = true;
        continueWhenReady(responseId);
      }
    },
    dropResponse(responseId) {
      for (const callId of responses.get(responseId)?.pendingCallIds ?? []) {
        responseIdsByCall.delete(callId);
      }

      responses.delete(responseId);
    },
    hasCall(callId) {
      return responseIdsByCall.has(callId);
    },
    resolveCall(callId) {
      const responseId = responseIdsByCall.get(callId);

      if (responseId === undefined) {
        return;
      }

      responseIdsByCall.delete(callId);
      responses.get(responseId)?.pendingCallIds.delete(callId);
      continueWhenReady(responseId);
    },
  };
}
