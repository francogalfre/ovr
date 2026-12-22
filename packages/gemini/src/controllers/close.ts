import {
  finishClosed,
  scheduleCloseFallback,
  sendClosingEvent,
} from "@ovr/gemini/controllers/lifecycle";
import { stopConnectionTracks } from "@ovr/gemini/controllers/resources";
import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";

export function closeSession(runtime: GeminiSessionRuntime): void {
  if (runtime.isClosed || runtime.isClosing) {
    return;
  }

  if (runtime.connection === null && runtime.interactionId === null) {
    logCloseRequest(runtime, false);
    finishClosed(runtime);
    return;
  }

  runtime.isClosing = true;
  runtime.closingEvent =
    runtime.setupAbortController === null ? "interaction.complete" : "interaction.cancel";
  logCloseRequest(runtime, true);
  stopConnectionTracks(runtime);
  runtime.setupAbortController?.abort();
  sendClosingEvent(runtime);

  if (isAwaitingClose(runtime)) {
    scheduleCloseFallback(runtime);
  }
}

function logCloseRequest(runtime: GeminiSessionRuntime, hasInteraction: boolean): void {
  runtime.logger.info("gemini.close.requested", {
    closingEvent: runtime.closingEvent,
    hasInteraction,
  });
}

function isAwaitingClose(runtime: GeminiSessionRuntime): boolean {
  if (runtime.setupAbortController !== null) {
    return true;
  }

  return (
    !runtime.isClosingEventSent && runtime.interactionId !== null && runtime.peerConnection !== null
  );
}
