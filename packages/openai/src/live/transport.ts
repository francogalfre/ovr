import type { JsonObject, LiveSessionConnection } from "@ovr/contracts/live/contract";
import type { LiveEvents } from "@ovr/contracts/live/schema";
import type { Logger } from "@ovr/observability/schema";
import { OPENAI_WEBRTC_TIMEOUT_IN_MILLISECONDS } from "@ovr/openai/live/limits";

export function waitForIceGathering(peer: RTCPeerConnection): Promise<void> {
  if (peer.iceGatheringState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      reject(new Error("OpenAI Live WebRTC negotiation timed out"));
    }, OPENAI_WEBRTC_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      peer.removeEventListener("icegatheringstatechange", handleChange);
    }

    function handleChange(): void {
      if (peer.iceGatheringState !== "complete") {
        return;
      }
      cleanup();
      resolve();
    }

    peer.addEventListener("icegatheringstatechange", handleChange);
  });
}

export function waitForChannelOpen(channel: RTCDataChannel): Promise<void> {
  if (channel.readyState === "open") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      cleanup();
      reject(new Error("OpenAI Live event channel timed out"));
    }, OPENAI_WEBRTC_TIMEOUT_IN_MILLISECONDS);

    function cleanup(): void {
      globalThis.clearTimeout(timeoutId);
      channel.removeEventListener("open", handleOpen);
      channel.removeEventListener("error", handleError);
      channel.removeEventListener("close", handleClose);
    }

    function handleOpen(): void {
      cleanup();
      resolve();
    }
    function handleError(): void {
      cleanup();
      reject(new Error("OpenAI Live event channel failed"));
    }
    function handleClose(): void {
      cleanup();
      reject(new Error("OpenAI Live event channel closed"));
    }

    channel.addEventListener("open", handleOpen, { once: true });
    channel.addEventListener("error", handleError, { once: true });
    channel.addEventListener("close", handleClose, { once: true });
  });
}

export function bindAudioTrack(
  peer: RTCPeerConnection,
  getConnection: () => LiveSessionConnection | null,
  events: LiveEvents,
): void {
  peer.addEventListener("track", (event) => {
    const audioElement = getConnection()?.audioElement;
    if (audioElement === undefined || audioElement === null) {
      return;
    }
    audioElement.srcObject = event.streams[0] ?? new MediaStream([event.track]);
    void audioElement.play().catch(() => {});
    events.audioStarted();
    events.speakingStarted();
  });
}
export function closePeerResources(
  peer: RTCPeerConnection | null,
  channel: RTCDataChannel | null,
  connection: LiveSessionConnection | null,
): void {
  if (channel !== null && channel.readyState !== "closed") {
    channel.close();
  }
  peer?.close();
  const audioElement = connection?.audioElement;
  if (audioElement !== undefined && audioElement !== null) {
    audioElement.srcObject = null;
  }
}

export function sendChannelEvent(
  channel: RTCDataChannel | null,
  event: JsonObject,
  logger: Logger,
): void {
  if (channel === null || channel.readyState !== "open") {
    return;
  }

  try {
    channel.send(JSON.stringify(event));
  } catch (error) {
    logger.warn("openai.send.failed", {
      message: error instanceof Error ? error.message : "",
    });
  }
}
