import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";
import {
  finishSetup,
  releaseResources,
  stopConnectionTracks,
} from "@ovr/gemini/controllers/resources";
import { sendEvent } from "@ovr/gemini/events/queue";
import { GEMINI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS } from "@ovr/gemini/limits";

export function finishClosed(runtime: GeminiSessionRuntime): void {
  if (runtime.isClosed) {
    return;
  }

  runtime.logger.info("gemini.closed", {
    interactionId: runtime.interactionId,
    hasPeerConnection: runtime.peerConnection !== null,
  });
  runtime.isClosed = true;
  runtime.isClosing = false;
  clearCloseTimeout(runtime);
  runtime.setupAbortController?.abort();
  finishSetup(runtime);
  releaseResources(runtime);
  runtime.queuedEvents.length = 0;
  runtime.pendingToolNames.clear();
  runtime.events.closed();
}

export function scheduleCloseFallback(runtime: GeminiSessionRuntime): void {
  clearCloseTimeout(runtime);
  runtime.closeTimeoutId = globalThis.setTimeout(() => {
    runtime.logger.warn("gemini.close.timeout", {
      timeoutInMilliseconds: GEMINI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS,
    });
    finishClosed(runtime);
  }, GEMINI_CLOSE_ACK_TIMEOUT_IN_MILLISECONDS);
}

export function sendClosingEvent(runtime: GeminiSessionRuntime): void {
  if (!runtime.isClosing || runtime.isClosingEventSent) {
    return;
  }

  const { closingEvent } = runtime;

  if (sendEvent(runtime, { event_type: closingEvent }, false)) {
    runtime.isClosingEventSent = true;
    runtime.logger.info("gemini.closing.sent", { closingEvent });
    scheduleCloseFallback(runtime);
  }
}

export function finishWithError(runtime: GeminiSessionRuntime, message: string): void {
  if (runtime.isClosed || runtime.isClosing) {
    return;
  }

  runtime.logger.error("gemini.failed", { message });
  runtime.isClosing = true;
  runtime.closingEvent = "interaction.cancel";
  stopConnectionTracks(runtime);
  runtime.events.error({ message });
  sendClosingEvent(runtime);
  awaitUnsentClosingEvent(runtime);
}

function awaitUnsentClosingEvent(runtime: GeminiSessionRuntime): void {
  if (runtime.isClosingEventSent) {
    return;
  }

  if (runtime.interactionId !== null && runtime.peerConnection !== null) {
    scheduleCloseFallback(runtime);
    return;
  }

  finishClosed(runtime);
}

function clearCloseTimeout(runtime: GeminiSessionRuntime): void {
  if (runtime.closeTimeoutId === null) {
    return;
  }

  globalThis.clearTimeout(runtime.closeTimeoutId);
  runtime.closeTimeoutId = null;
}
