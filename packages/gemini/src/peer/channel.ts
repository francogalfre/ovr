import {
  GEMINI_DETACH_TIMEOUT_IN_MILLISECONDS,
  GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/gemini/limits";
import type { ChannelOpening, Settle } from "@ovr/gemini/peer/schema";
import { waitForSettlement } from "@ovr/gemini/peer/wait";

export function waitForChannelOpen(channel: RTCDataChannel, signal: AbortSignal): Promise<void> {
  if (channel.readyState === "open") {
    return Promise.resolve();
  }

  return waitForSettlement({
    timeoutInMilliseconds: GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS,
    timeoutMessage: "Gemini Live event channel timed out",
    subscribe: (settle, listenerSignal) =>
      listenForOpening({ channel, signal }, settle, listenerSignal),
  });
}

function listenForOpening(
  opening: ChannelOpening,
  settle: Settle,
  listenerSignal: AbortSignal,
): void {
  const { channel, signal } = opening;
  const options = { once: true, signal: listenerSignal };

  function fail(message: string): void {
    settle(new Error(message));
  }

  channel.addEventListener("open", () => settle(null), options);
  channel.addEventListener("error", () => fail("Gemini Live event channel failed"), options);
  channel.addEventListener(
    "close",
    () => fail("Gemini Live event channel closed before opening"),
    options,
  );
  signal.addEventListener("abort", () => fail("Gemini Live setup was cancelled"), options);

  if (signal.aborted) {
    fail("Gemini Live setup was cancelled");
  }
}

export function waitForChannelClose(channel: RTCDataChannel): Promise<boolean> {
  if (channel.readyState === "closed") {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      resolve(false);
    }, GEMINI_DETACH_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      channel.removeEventListener("close", handleClose);
    }

    function handleClose(): void {
      cleanup();
      resolve(true);
    }

    channel.addEventListener("close", handleClose, { once: true });
  });
}
