import { finishWithError, sendClosingEvent } from "@ovr/gemini/controllers/lifecycle";
import { handleChannelMessage } from "@ovr/gemini/controllers/messages";
import type {
  ChannelAttachment,
  GeminiSessionRuntime,
  PeerAttempt,
} from "@ovr/gemini/controllers/schema";
import { flushQueuedEvents } from "@ovr/gemini/events/queue";

export function selectEventChannel(attempt: PeerAttempt): RTCDataChannel | null {
  if (attempt.remoteEventChannel?.readyState === "open") {
    return attempt.remoteEventChannel;
  }

  return [...attempt.eventChannels].find((channel) => channel.readyState === "open") ?? null;
}

export function attachEventChannel(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  channel: RTCDataChannel,
  isRemote: boolean,
): void {
  if (!registerEventChannel(runtime, attempt, channel, isRemote)) {
    return;
  }

  const attachment = { channel, isRemote, hasLoggedBinaryMessage: false };

  listenToChannel(runtime, attempt, attachment);

  if (isRemote) {
    runtime.logger.info("gemini.channel.remote", {
      interactionId: attempt.interactionId,
      label: channel.label,
    });
  }

  if (channel.readyState === "open") {
    adoptOpenChannel(runtime, attempt);
  }
}

function registerEventChannel(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  channel: RTCDataChannel,
  isRemote: boolean,
): boolean {
  if (attempt.eventChannels.has(channel)) {
    return false;
  }

  if (channel.label !== "" && channel.label !== "events") {
    runtime.logger.warn("gemini.channel.unexpected", { label: channel.label });
    return false;
  }

  attempt.eventChannels.add(channel);

  if (isRemote) {
    attempt.remoteEventChannel = channel;
  }

  return true;
}

function listenToChannel(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  attachment: ChannelAttachment,
): void {
  const { channel } = attachment;

  channel.addEventListener("message", (event) =>
    handleChannelMessage(runtime, attempt, attachment, event),
  );
  channel.addEventListener("open", () => handleChannelOpen(runtime, attempt, attachment));
  channel.addEventListener("close", () => handleChannelClose(runtime, attempt, attachment));
}

function adoptOpenChannel(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
): RTCDataChannel | null {
  const activeChannel = selectEventChannel(attempt);

  if (activeChannel !== null) {
    runtime.eventChannel = activeChannel;
  }

  return activeChannel;
}

function handleChannelOpen(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  attachment: ChannelAttachment,
): void {
  if (runtime.peerConnection !== attempt.peerConnection) {
    return;
  }

  const activeChannel = adoptOpenChannel(runtime, attempt);

  if (activeChannel === null) {
    return;
  }

  runtime.logger.info("gemini.channel.open", {
    interactionId: attempt.interactionId,
    label: attachment.channel.label,
    remote: attachment.isRemote,
    activeRemote: activeChannel === attempt.remoteEventChannel,
  });

  if (runtime.isClosing) {
    sendClosingEvent(runtime);
    return;
  }

  flushQueuedEvents(runtime, activeChannel);
}

function handleChannelClose(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  attachment: ChannelAttachment,
): void {
  attempt.eventChannels.delete(attachment.channel);

  if (runtime.peerConnection !== attempt.peerConnection) {
    return;
  }

  const activeChannel = adoptOpenChannel(runtime, attempt);
  const isExpected = runtime.isClosed || runtime.isClosing || runtime.reconnecting !== null;

  if (activeChannel !== null || isExpected) {
    return;
  }

  runtime.logger.warn("gemini.channel.closed", {
    interactionId: attempt.interactionId,
    remote: attachment.isRemote,
  });
  finishWithError(runtime, "Gemini Live event channel closed");
}
