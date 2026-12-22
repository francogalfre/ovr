import type { SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import { OPENAI_CLOSE_TIMEOUT_IN_MILLISECONDS } from "@ovr/openai/limits";
import { releaseRemoteAudio } from "@ovr/openai/peer/audio";
import { closePeerLink } from "@ovr/openai/peer/link";

export function discardAttempt(runtime: SessionRuntime): void {
  const attempt = runtime.attempt;

  if (attempt === null) {
    return;
  }

  silenceAttempt(runtime);
  runtime.attempt = null;
  attempt.gate.fail(new Error("OpenAI Live connection was discarded"));
  attempt.cancellation.abort();
  closePeerLink(attempt.link);
}

export function finishSession(runtime: SessionRuntime): void {
  if (runtime.isClosed) {
    return;
  }

  runtime.isClosed = true;

  if (runtime.closeTimeoutId !== null) {
    globalThis.clearTimeout(runtime.closeTimeoutId);
  }

  stopTracks(runtime);
  discardAttempt(runtime);
  runtime.logger.info("openai.closed");
  runtime.events.closed();
}

export function failSession(runtime: SessionRuntime, message: string): void {
  if (runtime.isClosed) {
    return;
  }

  runtime.logger.error("openai.failed", { message });
  runtime.events.error({ message });
  finishSession(runtime);
}

export function closeSession(runtime: SessionRuntime): void {
  if (runtime.isClosed || runtime.isClosing) {
    return;
  }

  runtime.logger.info("openai.close.requested");
  runtime.isClosing = true;
  stopTracks(runtime);
  silenceAttempt(runtime);

  if (runtime.attempt?.isStarted !== true || runtime.attempt.link.channel.readyState !== "open") {
    finishSession(runtime);
    return;
  }

  sendSessionEvent(runtime, { type: "session.close", event_id: crypto.randomUUID() });
  scheduleCloseFallback(runtime);
}

function scheduleCloseFallback(runtime: SessionRuntime): void {
  const timeoutInMilliseconds =
    runtime.options.closeTimeoutInMilliseconds ?? OPENAI_CLOSE_TIMEOUT_IN_MILLISECONDS;

  runtime.closeTimeoutId = globalThis.setTimeout(() => {
    runtime.logger.warn("openai.close.timeout", { timeoutInMilliseconds });
    finishSession(runtime);
  }, timeoutInMilliseconds);
}

function stopTracks(runtime: SessionRuntime): void {
  runtime.connection?.microphone.stop();
  runtime.camera?.stop();
  runtime.camera = null;
}

function silenceAttempt(runtime: SessionRuntime): void {
  const attempt = runtime.attempt;

  if (attempt === null) {
    return;
  }

  attempt.speech.stop();

  if (attempt.remoteStream !== null) {
    releaseRemoteAudio({
      element: runtime.connection?.audioElement ?? null,
      stream: attempt.remoteStream,
      logger: runtime.logger,
    });
  }
}
