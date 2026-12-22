import { finishSession } from "@ovr/openai/controllers/lifecycle";
import type { ConnectionAttempt, SessionRuntime } from "@ovr/openai/controllers/schema";
import { createServerEventHandlers } from "@ovr/openai/controllers/handlers";
import { dispatchServerEvent } from "@ovr/openai/events/dispatch";
import type { ServerEventHandlers } from "@ovr/openai/events/schema";
import { parseServerEvent } from "@ovr/openai/events/parse";
import { playRemoteAudio } from "@ovr/openai/peer/audio";
import { readMessageText } from "@ovr/openai/peer/channel";

export function listenToAttempt(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
  handleLost: () => void,
): void {
  const { peer, channel } = attempt.link;
  const handlers = createServerEventHandlers(runtime, attempt);

  function handleBroken(): void {
    if (runtime.attempt === attempt) {
      handleBrokenAttempt(runtime, attempt, handleLost);
    }
  }

  channel.addEventListener("message", (message) => {
    if (runtime.attempt === attempt) {
      handleMessage(runtime, message, handlers);
    }
  });
  channel.addEventListener("close", handleBroken);
  channel.addEventListener("error", handleBroken);
  peer.addEventListener("connectionstatechange", () => {
    if (peer.connectionState === "failed") {
      handleBroken();
    }
  });
  peer.addEventListener("track", (event) => handleRemoteTrack(runtime, attempt, event));
}

function handleBrokenAttempt(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
  handleLost: () => void,
): void {
  if (runtime.isClosing) {
    finishSession(runtime);
    return;
  }

  if (!attempt.isStarted) {
    attempt.gate.fail(new Error("OpenAI Live connection failed (connection_failed)"));
    return;
  }

  handleLost();
}

function handleMessage(
  runtime: SessionRuntime,
  message: MessageEvent,
  handlers: ServerEventHandlers,
): void {
  const text = readMessageText(message);

  if (text === null) {
    return;
  }

  const event = parseServerEvent(text);

  if (event === null) {
    runtime.logger.debug("openai.event.ignored", { characterCount: text.length });
    return;
  }

  dispatchServerEvent(event, handlers);
}

function handleRemoteTrack(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
  event: RTCTrackEvent,
): void {
  if (runtime.attempt !== attempt || runtime.isClosing) {
    return;
  }

  const stream = event.streams[0] ?? new MediaStream([event.track]);
  attempt.remoteStream = stream;
  playRemoteAudio({
    element: runtime.connection?.audioElement ?? null,
    stream,
    logger: runtime.logger,
  });
  attempt.speech.listen(stream);
}
