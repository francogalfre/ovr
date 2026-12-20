import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { Logger } from "@ovr/observability/schema";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";

type GeminiSessionLifecycleOptions = {
  events: LiveEvents;
  logger?: Logger;
  getIsClosed: () => boolean;
  setIsClosed: (closed: boolean) => void;
  getIsClosing: () => boolean;
  setIsClosing: (closing: boolean) => void;
  getCloseTimeoutId: () => ReturnType<typeof setTimeout> | null;
  setCloseTimeoutId: (timeoutId: ReturnType<typeof setTimeout> | null) => void;
  abortSetup: () => void;
  cleanupResources: () => void;
  stopTracks: () => void;
  clearQueuedEvents: () => void;
  clearPendingToolNames: () => void;
  getInteractionId: () => string | null;
  hasPeerConnection: () => boolean;
  getClosingEvent: () => "interaction.complete" | "interaction.cancel";
  setClosingEvent: (event: "interaction.complete" | "interaction.cancel") => void;
  isClosingEventSent: () => boolean;
  setClosingEventSent: (sent: boolean) => void;
  sendEvent: (event: JsonObject, queueWhenUnavailable?: boolean) => boolean;
  closeAckTimeout: number;
};

export function createGeminiSessionLifecycle(options: GeminiSessionLifecycleOptions) {
  const logger = (options.logger ?? NOOP_LOGGER).withScope("gemini");
  let hasEmittedClosed = false;

  function finishClosed(): void {
    if (hasEmittedClosed) {
      return;
    }

    hasEmittedClosed = true;
    logger.info("gemini.closed", {
      interactionId: options.getInteractionId(),
      hasPeerConnection: options.hasPeerConnection(),
    });
    options.setIsClosed(true);
    options.setIsClosing(false);
    const closeTimeoutId = options.getCloseTimeoutId();
    if (closeTimeoutId !== null) {
      globalThis.clearTimeout(closeTimeoutId);
      options.setCloseTimeoutId(null);
    }
    options.abortSetup();
    options.cleanupResources();
    options.clearQueuedEvents();
    options.clearPendingToolNames();
    options.events.closed();
  }

  function scheduleCloseFallback(): void {
    const previousTimeoutId = options.getCloseTimeoutId();
    if (previousTimeoutId !== null) {
      globalThis.clearTimeout(previousTimeoutId);
    }

    options.setCloseTimeoutId(
      globalThis.setTimeout(() => {
        logger.warn("gemini.close.timeout", {
          timeoutInMilliseconds: options.closeAckTimeout,
        });
        finishClosed();
      }, options.closeAckTimeout),
    );
  }

  function sendClosingEvent(): void {
    if (!options.getIsClosing() || options.isClosingEventSent()) {
      return;
    }

    const closingEvent = options.getClosingEvent();

    if (options.sendEvent({ event_type: closingEvent }, false)) {
      options.setClosingEventSent(true);
      logger.info("gemini.closing.sent", { closingEvent });
      scheduleCloseFallback();
    }
  }

  function finishWithError(message: string): void {
    if (options.getIsClosed() || options.getIsClosing()) {
      return;
    }

    logger.error("gemini.failed", { message });
    options.setIsClosing(true);
    options.setClosingEvent("interaction.cancel");
    options.stopTracks();
    options.events.error({ message });
    sendClosingEvent();
    if (!options.isClosingEventSent()) {
      if (options.getInteractionId() !== null && options.hasPeerConnection()) {
        scheduleCloseFallback();
      } else {
        finishClosed();
      }
    }
  }

  return { finishClosed, scheduleCloseFallback, sendClosingEvent, finishWithError };
}
