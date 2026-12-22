import { attachEventChannel, selectEventChannel } from "@ovr/gemini/controllers/channels";
import { finishWithError, sendClosingEvent } from "@ovr/gemini/controllers/lifecycle";
import type {
  GeminiSessionRuntime,
  PeerAttempt,
  PeerRequest,
} from "@ovr/gemini/controllers/schema";
import { flushQueuedEvents } from "@ovr/gemini/events/queue";
import { playRemoteAudio } from "@ovr/gemini/peer/audio";
import { waitForChannelOpen } from "@ovr/gemini/peer/channel";
import { negotiatePeerConnection } from "@ovr/gemini/peer/negotiate";

export async function connectPeer(
  runtime: GeminiSessionRuntime,
  request: PeerRequest,
): Promise<void> {
  const { interactionId, connection } = runtime;

  if (interactionId === null || connection === null || runtime.isClosed) {
    return;
  }

  const attempt = createPeerAttempt(runtime, interactionId, request);

  addMicrophone(attempt.peerConnection, connection.microphone);
  listenToPeer(runtime, attempt);

  const localChannel = openEventChannel(runtime, attempt);

  await negotiatePeerConnection({
    peerConnection: attempt.peerConnection,
    interactionId,
    apiKey: runtime.options.apiKey,
    requestFetch: runtime.requestFetch,
    signal: request.signal,
    logger: runtime.logger,
  });
  await waitForChannelOpen(localChannel, request.signal);
  activatePeer(runtime, attempt, request.signal);
}

function createPeerAttempt(
  runtime: GeminiSessionRuntime,
  interactionId: string,
  request: PeerRequest,
): PeerAttempt {
  const peerConnection = runtime.createPeerConnection();
  runtime.peerConnection = peerConnection;

  return {
    peerConnection,
    interactionId,
    eventChannels: new Set(),
    remoteEventChannel: null,
    handleServerEvent: request.handleServerEvent,
  };
}

function addMicrophone(peerConnection: RTCPeerConnection, microphone: MediaStreamTrack): void {
  peerConnection.addTrack(microphone, new MediaStream([microphone]));
}

function listenToPeer(runtime: GeminiSessionRuntime, attempt: PeerAttempt): void {
  const { peerConnection } = attempt;

  peerConnection.addEventListener("track", (event) => handleRemoteTrack(runtime, attempt, event));
  peerConnection.addEventListener("connectionstatechange", () =>
    handleConnectionState(runtime, attempt),
  );
}

function handleRemoteTrack(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  event: RTCTrackEvent,
): void {
  const audioElement = runtime.connection?.audioElement;

  if (runtime.peerConnection !== attempt.peerConnection) {
    return;
  }

  if (audioElement === undefined || audioElement === null) {
    return;
  }

  const stream = event.streams[0] ?? new MediaStream([event.track]);

  playRemoteAudio({ element: audioElement, stream, logger: runtime.logger });
}

function handleConnectionState(runtime: GeminiSessionRuntime, attempt: PeerAttempt): void {
  const isCurrentPeer = runtime.peerConnection === attempt.peerConnection;
  const hasFailed = attempt.peerConnection.connectionState === "failed";

  if (!isCurrentPeer || !hasFailed || runtime.isClosed || runtime.isClosing) {
    return;
  }

  runtime.logger.warn("gemini.peer.failed", { interactionId: attempt.interactionId });
  finishWithError(runtime, "Gemini Live WebRTC connection failed");
}

function openEventChannel(runtime: GeminiSessionRuntime, attempt: PeerAttempt): RTCDataChannel {
  const localChannel = attempt.peerConnection.createDataChannel("events");

  runtime.eventChannel = localChannel;
  attachEventChannel(runtime, attempt, localChannel, false);
  attempt.peerConnection.addEventListener("datachannel", (event) => {
    if (runtime.peerConnection === attempt.peerConnection) {
      attachEventChannel(runtime, attempt, event.channel, true);
    }
  });

  return localChannel;
}

function activatePeer(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  signal: AbortSignal,
): void {
  if (runtime.peerConnection !== attempt.peerConnection || runtime.isClosed || signal.aborted) {
    return;
  }

  if (runtime.isClosing) {
    sendClosingEvent(runtime);
    return;
  }

  runtime.videoFrames?.setTrack(runtime.camera);

  const activeChannel = selectEventChannel(attempt);

  if (activeChannel !== null) {
    runtime.eventChannel = activeChannel;
    flushQueuedEvents(runtime, activeChannel);
  }
}
