import type { JsonObject } from "@ovr/contracts/live/contract";
import type { GeminiSessionRuntime } from "@ovr/gemini/controllers/schema";

export function sendEvent(
  runtime: GeminiSessionRuntime,
  event: JsonObject,
  queueWhenUnavailable = true,
): boolean {
  if (runtime.isClosed) {
    return false;
  }

  const channel = runtime.eventChannel;

  if (channel?.readyState === "open" && trySend(runtime, channel, event)) {
    return true;
  }

  if (queueWhenUnavailable && !runtime.isClosing) {
    runtime.queuedEvents.push(event);
    return true;
  }

  return false;
}

export function flushQueuedEvents(runtime: GeminiSessionRuntime, channel: RTCDataChannel): void {
  if (runtime.eventChannel !== channel || channel.readyState !== "open" || runtime.isClosing) {
    return;
  }

  while (runtime.queuedEvents.length > 0) {
    const event = runtime.queuedEvents.shift();

    if (event === undefined) {
      return;
    }

    if (!trySend(runtime, channel, event)) {
      runtime.queuedEvents.unshift(event);
      return;
    }
  }
}

function trySend(
  runtime: GeminiSessionRuntime,
  channel: RTCDataChannel,
  event: JsonObject,
): boolean {
  try {
    channel.send(JSON.stringify(event));
    return true;
  } catch (error) {
    runtime.logger.warn("gemini.event.send_failed", {
      errorName: error instanceof Error ? error.name : "unknown",
    });
    return false;
  }
}
