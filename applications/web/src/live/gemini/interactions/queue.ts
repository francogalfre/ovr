import type { JsonObject } from "@/live/contract";

export function createGeminiEventQueue(options: {
  getChannel: () => RTCDataChannel | null;
  isClosed: () => boolean;
  isClosing: () => boolean;
}) {
  const queuedEvents: JsonObject[] = [];

  function sendEvent(event: JsonObject, queueWhenUnavailable = true): boolean {
    if (options.isClosed()) {
      return false;
    }

    const channel = options.getChannel();
    if (channel?.readyState === "open") {
      try {
        channel.send(JSON.stringify(event));
        return true;
      } catch {
        // The channel may close between checking its state and sending.
      }
    }

    if (queueWhenUnavailable && !options.isClosing()) {
      queuedEvents.push(event);
      return true;
    }

    return false;
  }

  function flushQueuedEvents(channel: RTCDataChannel): void {
    if (options.getChannel() !== channel || channel.readyState !== "open" || options.isClosing()) {
      return;
    }

    while (queuedEvents.length > 0) {
      const event = queuedEvents.shift();
      if (event === undefined) {
        return;
      }

      try {
        channel.send(JSON.stringify(event));
      } catch {
        queuedEvents.unshift(event);
        return;
      }
    }
  }

  function clear(): void {
    queuedEvents.length = 0;
  }

  return { sendEvent, flushQueuedEvents, clear };
}
