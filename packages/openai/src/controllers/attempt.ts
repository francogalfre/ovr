import { createStartGate } from "@ovr/openai/controllers/gate";
import { syncCamera } from "@ovr/openai/controllers/camera";
import { listenToAttempt } from "@ovr/openai/controllers/listeners";
import type { ConnectionAttempt, SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import {
  OPENAI_SPEECH_POLL_IN_MILLISECONDS,
  OPENAI_START_TIMEOUT_IN_MILLISECONDS,
} from "@ovr/openai/limits";
import { createPeerLink } from "@ovr/openai/peer/link";
import { createBrowserAudioLevelMeter } from "@ovr/openai/peer/meter";
import { createOfferSdp } from "@ovr/openai/peer/offer";
import { createSpeechMonitor } from "@ovr/openai/peer/speech";
import { buildSessionConfiguration } from "@ovr/openai/services/configuration";
import { createOpenAISession } from "@ovr/openai/services/session";
import { buildContinuationEvent } from "@ovr/openai/tools/outputs";
import { createPendingToolCalls } from "@ovr/openai/tools/pending";

export async function connectAttempt(
  runtime: SessionRuntime,
  microphone: MediaStreamTrack,
  handleLost: () => void,
): Promise<void> {
  const attempt = createAttempt(runtime, microphone);
  runtime.attempt = attempt;
  listenToAttempt(runtime, attempt, handleLost);

  await Promise.all([exchangeDescriptions(runtime, attempt), attempt.gate.started]);
}

function createAttempt(runtime: SessionRuntime, microphone: MediaStreamTrack): ConnectionAttempt {
  const { options } = runtime;
  const createPeerConnection = options.createPeerConnection ?? (() => new RTCPeerConnection());

  return {
    link: createPeerLink({ createPeerConnection, microphone }),
    cancellation: new AbortController(),
    gate: createStartGate(
      options.startTimeoutInMilliseconds ?? OPENAI_START_TIMEOUT_IN_MILLISECONDS,
    ),
    speech: createSpeechMonitor({
      events: runtime.events,
      createMeter: options.createAudioLevelMeter ?? createBrowserAudioLevelMeter,
      pollIntervalInMilliseconds: OPENAI_SPEECH_POLL_IN_MILLISECONDS,
    }),
    toolCalls: createPendingToolCalls(() => sendSessionEvent(runtime, buildContinuationEvent())),
    remoteStream: null,
    isStarted: false,
    hasAnnouncedCamera: false,
  };
}

async function exchangeDescriptions(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
): Promise<void> {
  await syncCamera(runtime, attempt);
  const offerSdp = await createOfferSdp(attempt.link.peer);

  if (runtime.attempt !== attempt) {
    return;
  }

  const answerSdp = await createOpenAISession({
    fetch: runtime.options.fetch ?? fetch,
    apiKey: runtime.options.apiKey,
    offerSdp,
    signal: attempt.cancellation.signal,
    configuration: buildSessionConfiguration(runtime.options),
    logger: runtime.logger,
  });

  if (runtime.attempt !== attempt) {
    return;
  }

  await attempt.link.peer.setRemoteDescription({ type: "answer", sdp: answerSdp });
}
