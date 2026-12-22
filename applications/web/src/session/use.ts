import { createRef, useEffect, useReducer, useState } from "react";

import { useSessionActions } from "@/session/actions";
import { createBrowserSessionDependencies } from "@/session/browser";
import { useSessionCamera } from "@/session/camera";
import { createSessionController } from "@/session/controller";
import { INITIAL_SESSION_STATE, transitionSession } from "@/session/machine";
import { useCameraSharing } from "@/session/sharing";
import { useSessionEffects } from "@/session/effects";
import type { ReportingPorts, Session, SessionFailure, SessionSettings } from "@/session/schema";

export function useSession(settings: SessionSettings): Session {
  const { state, caption, failure, ...reportPorts } = useSessionReport();
  const isSessionActive = state !== "idle" && state !== "error";
  const camera = useSessionCamera();
  const sharing = useCameraSharing({
    track: camera.cameraTrack,
    isCameraEnabled: camera.isCameraEnabled,
    isSessionActive,
  });
  const { controller, videoElementRef, audioElementRef } = useSessionController({
    ...reportPorts,
    recordActivity: sharing.recordActivity,
    readCameraGeneration: camera.readCameraGeneration,
  });

  useSessionEffects({
    controller,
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

function useSessionReport() {
  const [state, dispatch] = useReducer(transitionSession, INITIAL_SESSION_STATE);
  const [caption, showCaption] = useState("");
  const [failure, showFailure] = useState<SessionFailure | null>(null);

  return { state, dispatch, caption, showCaption, failure, showFailure };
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
