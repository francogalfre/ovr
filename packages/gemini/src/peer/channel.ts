import {
  GEMINI_DETACH_TIMEOUT_IN_MILLISECONDS,
  GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/gemini/limits";

export function waitForChannelOpen(channel: RTCDataChannel, signal: AbortSignal): Promise<void> {
  if (channel.readyState === "open") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      reject(new Error("Gemini Live event channel timed out"));
    }, GEMINI_WEBRTC_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      channel.removeEventListener("open", handleOpen);
      channel.removeEventListener("error", handleError);
      channel.removeEventListener("close", handleClose);
      signal.removeEventListener("abort", handleAbort);
    }

    function handleOpen(): void {
      cleanup();
      resolve();
    }

    function handleError(): void {
      cleanup();
      reject(new Error("Gemini Live event channel failed"));
    }

    function handleClose(): void {
      cleanup();
      reject(new Error("Gemini Live event channel closed before opening"));
    }

    function handleAbort(): void {
      cleanup();
      reject(new Error("Gemini Live setup was cancelled"));
    }

    channel.addEventListener("open", handleOpen, { once: true });
    channel.addEventListener("error", handleError, { once: true });
    channel.addEventListener("close", handleClose, { once: true });
    signal.addEventListener("abort", handleAbort, { once: true });
    if (signal.aborted) {
      handleAbort();
    }
  });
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
