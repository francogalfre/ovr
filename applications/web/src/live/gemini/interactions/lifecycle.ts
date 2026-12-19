import type { JsonObject } from "@/live/contract";
import type { LiveEvents } from "@/live/schema";

type GeminiSessionLifecycleOptions = {
  events: LiveEvents;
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
  let hasEmittedClosed = false;

  function finishClosed(): void {
    if (hasEmittedClosed) {
      return;
    }

    hasEmittedClosed = true;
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

    options.setCloseTimeoutId(globalThis.setTimeout(finishClosed, options.closeAckTimeout));
  }

  function sendClosingEvent(): void {
    if (!options.getIsClosing() || options.isClosingEventSent()) {
      return;
    }

    if (options.sendEvent({ event_type: options.getClosingEvent() }, false)) {
      options.setClosingEventSent(true);
      scheduleCloseFallback();
    }
  }

  function finishWithError(message: string): void {
    if (options.getIsClosed() || options.getIsClosing()) {
      return;
    }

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
