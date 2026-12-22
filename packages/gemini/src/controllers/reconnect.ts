import { finishWithError } from "@ovr/gemini/controllers/lifecycle";
import { connectPeer } from "@ovr/gemini/controllers/peer";
import { closePeerConnection } from "@ovr/gemini/controllers/resources";
import type { GeminiSessionRuntime, PeerRequest } from "@ovr/gemini/controllers/schema";
import { sendEvent } from "@ovr/gemini/events/queue";
import { waitForChannelClose } from "@ovr/gemini/peer/channel";

export async function reconnectSession(
  runtime: GeminiSessionRuntime,
  handleServerEvent: PeerRequest["handleServerEvent"],
): Promise<void> {
  const { interactionId } = runtime;

  if (!canReconnect(runtime)) {
    return;
  }

  runtime.logger.info("gemini.reconnect.start", { interactionId });
  runtime.videoFrames?.setTrack(null);
  runtime.reconnecting = Promise.resolve()
    .then(() => replacePeer(runtime, handleServerEvent))
    .catch(() => {
      runtime.logger.warn("gemini.reconnect.failed", { interactionId });
      finishWithError(runtime, "Gemini Live could not reconnect");
    })
    .finally(() => {
      runtime.reconnecting = null;
    });

  await runtime.reconnecting;
}

function canReconnect(runtime: GeminiSessionRuntime): boolean {
  return (
    runtime.reconnecting === null &&
    !runtime.isClosed &&
    !runtime.isClosing &&
    runtime.interactionId !== null
  );
}

async function replacePeer(
  runtime: GeminiSessionRuntime,
  handleServerEvent: PeerRequest["handleServerEvent"],
): Promise<void> {
  const { interactionId, eventChannel } = runtime;

  if (eventChannel?.readyState === "open") {
    await detachChannel(runtime, eventChannel);
  }

  closePeerConnection(runtime);
  await connectPeer(runtime, { handleServerEvent, signal: new AbortController().signal });
  runtime.logger.info("gemini.reconnect.connected", { interactionId });
}

async function detachChannel(
  runtime: GeminiSessionRuntime,
  channel: RTCDataChannel,
): Promise<void> {
  runtime.logger.info("gemini.reconnect.detach", { interactionId: runtime.interactionId });
  sendEvent(runtime, { event_type: "interaction.disconnect" }, false);
  channel.close();

  const isDetached = await waitForChannelClose(channel);

  if (!isDetached) {
    throw new Error("Gemini Live did not detach before reconnecting");
  }
}
