import { z } from "zod";

import { NEXT_STEP_TOOL_NAME } from "@ovr/shared/tools/task";
import { setMicrophoneMuted } from "@ovr/copilot/audio/microphone";
import { buildSessionOptions } from "@ovr/copilot/session/connect";
import { classifyFailureMessage, classifyMicrophoneError } from "@ovr/copilot/session/failure";
import { createSessionListener } from "@ovr/copilot/session/listener";
import type {
  SessionController,
  SessionDependencies,
  SessionFailure,
  SessionResources,
  SessionSettings,
  SessionToolRequest,
} from "@ovr/copilot/session/schema";

const ThrownErrorSchema = z.instanceof(Error);

export function createSessionController(dependencies: SessionDependencies): SessionController {
  const resources: SessionResources = {
    attempt: 0,
    liveSession: null,
    sessionId: "",
    unsubscribe: null,
    microphoneTrack: null,
    sourceCameraTrack: null,
    sessionCameraTrack: null,
    isMuted: false,
    stopVoiceWatch: null,
    redrawStep: null,
  };

  return {
    start: (settings) => startSession(resources, dependencies, settings),
    stop: () => {
      dependencies.endTask();
      stopSession(resources, dependencies);
    },
    shareCamera: (track) => {
      dependencies.forgetSearchView();
      shareCamera(resources, track);
    },
    setMuted: (isMuted) => muteMicrophone(resources, dependencies, isMuted),
    redrawStep: () => resources.redrawStep?.(),
    dispose: () => abandonSession(resources, dependencies),
  };
}

function releaseSessionResources(resources: SessionResources): void {
  resources.unsubscribe?.();
  resources.unsubscribe = null;
  resources.liveSession?.close();
  resources.liveSession = null;
  resources.sessionCameraTrack?.stop();
  resources.sessionCameraTrack = null;
  resources.stopVoiceWatch?.();
  resources.stopVoiceWatch = null;
  resources.microphoneTrack?.stop();
  resources.microphoneTrack = null;
  resources.redrawStep = null;
}

function abandonSession(resources: SessionResources, dependencies: SessionDependencies): void {
  resources.attempt += 1;
  muteMicrophone(resources, dependencies, false);
  releaseSessionResources(resources);
  dependencies.forgetSearchView();
  dependencies.forgetShownHands();
}

function resetMessages(dependencies: SessionDependencies): void {
  dependencies.showNotice("");
  dependencies.showFailure(null);
}

function stopSession(resources: SessionResources, dependencies: SessionDependencies): void {
  abandonSession(resources, dependencies);
  resetMessages(dependencies);
  dependencies.clearDrawings();
  dependencies.dispatch("stop");
}

function failSession(
  resources: SessionResources,
  dependencies: SessionDependencies,
  failure: SessionFailure,
): void {
  abandonSession(resources, dependencies);
  dependencies.showFailure(failure);
  dependencies.dispatch("error");
}

function dropSession(
  resources: SessionResources,
  dependencies: SessionDependencies,
  failure: SessionFailure,
): void {
  dependencies.clearDrawings();
  failSession(resources, dependencies, failure);
}

function failLiveSession(
  resources: SessionResources,
  dependencies: SessionDependencies,
  failure: SessionFailure,
): void {
  const isConnected = resources.redrawStep !== null;

  if (isConnected) {
    dropSession(resources, dependencies, failure === "generic" ? "dropped" : failure);
    return;
  }

  failSession(resources, dependencies, failure);
}

async function startSession(
  resources: SessionResources,
  dependencies: SessionDependencies,
  settings: SessionSettings,
): Promise<void> {
  abandonSession(resources, dependencies);

  const attempt = resources.attempt;

  resetMessages(dependencies);
  dependencies.clearDrawings();
  dependencies.dispatch("start");

  try {
    const microphoneTrack = await dependencies.startMicrophone();

    if (attempt !== resources.attempt) {
      microphoneTrack.stop();
      return;
    }

    resources.microphoneTrack = microphoneTrack;
    setMicrophoneMuted(microphoneTrack, resources.isMuted);
    resources.stopVoiceWatch = dependencies.watchMicrophone(microphoneTrack, () => {
      if (!resources.isMuted) {
        dependencies.recordActivity();
      }
    });
    await connectSession(resources, dependencies, settings, microphoneTrack);
  } catch (error) {
    if (attempt === resources.attempt) {
      const thrownError = ThrownErrorSchema.safeParse(error).data ?? null;

      failSession(resources, dependencies, classifyStartError(resources, thrownError));
    }
  }
}

function classifyStartError(resources: SessionResources, error: Error | null): SessionFailure {
  if (error === null) {
    return "generic";
  }

  return resources.microphoneTrack === null
    ? classifyMicrophoneError(error)
    : classifyFailureMessage(error.message);
}

async function connectSession(
  resources: SessionResources,
  dependencies: SessionDependencies,
  settings: SessionSettings,
  microphoneTrack: MediaStreamTrack,
): Promise<void> {
  const attempt = resources.attempt;
  const liveSession = openSession(resources, dependencies, settings);

  resources.sessionCameraTrack = resources.sourceCameraTrack?.clone() ?? null;
  await liveSession.connect({
    microphone: microphoneTrack,
    camera: resources.sessionCameraTrack,
    audioElement: dependencies.readAudioElement(),
  });

  if (attempt === resources.attempt) {
    dependencies.dispatch("connected");
    resources.redrawStep = () =>
      redrawTaskStep(dependencies, {
        toolCall: { callId: "restore", name: NEXT_STEP_TOOL_NAME, arguments: { go: "repeat" } },
        settings,
        sessionId: resources.sessionId,
        isCurrentSession: () => resources.liveSession === liveSession,
      });
    resources.redrawStep();
  }
}

function redrawTaskStep(dependencies: SessionDependencies, request: SessionToolRequest): void {
  if (dependencies.readTaskContext() !== null) {
    void dependencies.answerTool(request);
  }
}

function openSession(
  resources: SessionResources,
  dependencies: SessionDependencies,
  settings: SessionSettings,
): NonNullable<SessionResources["liveSession"]> {
  const sessionId = dependencies.createSessionIdentifier();
  resources.sessionId = sessionId;
  const logger = dependencies.createLogger(settings, sessionId);
  const liveSession = dependencies.createSession(
    buildSessionOptions(
      settings,
      dependencies.documents,
      logger,
      dependencies.readTaskContext(),
      dependencies.readMemoryContext(),
    ),
  );

  resources.liveSession = liveSession;
  resources.unsubscribe = liveSession.subscribe(
    createSessionListener({
      liveSession,
      settings,
      sessionId,
      dependencies,
      isCurrentSession: () => resources.liveSession === liveSession,
      fail: (failure) => failLiveSession(resources, dependencies, failure),
      end: () => dropSession(resources, dependencies, "dropped"),
    }),
  );

  return liveSession;
}

function shareCamera(resources: SessionResources, track: MediaStreamTrack | null): void {
  resources.sourceCameraTrack = track;

  if (resources.liveSession === null) {
    return;
  }

  resources.sessionCameraTrack?.stop();
  resources.sessionCameraTrack = track?.clone() ?? null;
  resources.liveSession.setCamera(resources.sessionCameraTrack);
}

function muteMicrophone(
  resources: SessionResources,
  dependencies: SessionDependencies,
  isMuted: boolean,
): void {
  resources.isMuted = isMuted;
  dependencies.showMuted(isMuted);

  if (resources.microphoneTrack !== null) {
    setMicrophoneMuted(resources.microphoneTrack, isMuted);
  }
}
