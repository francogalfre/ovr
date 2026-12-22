import { createRef, useEffect, useReducer, useState } from "react";

import { useSessionActions } from "@/session/actions";
import { useScreenAwake } from "@/session/awake";
import { createBrowserSessionDependencies } from "@/session/browser";
import { useSessionCamera } from "@/session/camera";
import { createSessionController } from "@/session/controller";
import { INITIAL_SESSION_STATE, transitionSession } from "@/session/machine";
import { useCameraSharing } from "@/session/sharing";
import { useMarkTracking } from "@/session/tracking";
import type {
  ReportingPorts,
  Session,
  SessionController,
  SessionFailure,
  SessionSettings,
} from "@/session/schema";

export function useSession(settings: SessionSettings): Session {
  const [state, dispatch] = useReducer(transitionSession, INITIAL_SESSION_STATE);
  const [caption, showCaption] = useState("");
  const [failure, showFailure] = useState<SessionFailure | null>(null);
  const isSessionActive = state !== "idle" && state !== "error";
  const camera = useSessionCamera();
  const sharing = useCameraSharing({
    track: camera.cameraTrack,
    isCameraEnabled: camera.isCameraEnabled,
    isSessionActive,
  });
  const { controller, videoElementRef, audioElementRef } = useSessionController({
    dispatch,
    showCaption,
    showFailure,
    recordActivity: sharing.recordActivity,
    readCameraGeneration: camera.readCameraGeneration,
  });

  useSharedCamera(controller, sharing.sharedTrack);
  useScreenAwake(isSessionActive);
  useMarkTracking({
    isSessionActive,
    cameraTrack: sharing.sharedTrack,
    settings,
    videoElementRef,
  });

  const actions = useSessionActions({ controller, audioElementRef, settings, isSessionActive });

  function switchCamera(): void {
    controller.shareCamera(null);
    camera.switchCamera();
  }

  return {
    ...camera,
    sharedTrack: sharing.sharedTrack,
    isCameraPaused: sharing.isCameraPaused,
    resumeCamera: sharing.recordActivity,
    switchCamera,
    state,
    caption,
    failure,
    videoElementRef,
    audioElementRef,
    ...actions,
  };
}

function useSessionController(ports: ReportingPorts) {
  const [videoHandle] = useState(() => createRef<HTMLVideoElement>());
  const [audioHandle] = useState(() => createRef<HTMLAudioElement>());
  const [controller] = useState(() =>
    createSessionController(
      createBrowserSessionDependencies({
        ...ports,
        readAudioElement: () => audioHandle.current,
        readVideoElement: () => videoHandle.current,
      }),
    ),
  );

  useEffect(
    function releaseSessionOnUnmount() {
      return () => controller.dispose();
    },
    [controller],
  );

  return { controller, videoElementRef: videoHandle, audioElementRef: audioHandle };
}

function useSharedCamera(controller: SessionController, track: MediaStreamTrack | null): void {
  useEffect(
    function shareCameraWithSession() {
      controller.shareCamera(track);
    },
    [controller, track],
  );
}
