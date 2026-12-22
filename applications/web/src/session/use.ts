import { createRef, useEffect, useReducer, useState } from "react";

import { createBrowserSessionDependencies } from "@/session/browser";
import { useSessionCamera } from "@/session/camera";
import { createSessionController } from "@/session/controller";
import { INITIAL_SESSION_STATE, transitionSession } from "@/session/machine";
import type { SessionState } from "@/session/machine";
import { useMarkTracking } from "@/session/tracking";
import type {
  ReportingPorts,
  Session,
  SessionController,
  SessionFailure,
  SessionSettings,
} from "@/session/schema";

export function isSessionActive(state: SessionState): boolean {
  return state !== "idle" && state !== "error";
}

export function useSession(settings: SessionSettings): Session {
  const [state, dispatch] = useReducer(transitionSession, INITIAL_SESSION_STATE);
  const [caption, showCaption] = useState("");
  const [failure, showFailure] = useState<SessionFailure | null>(null);
  const camera = useSessionCamera();
  const { controller, videoElementRef, audioElementRef } = useSessionController({
    dispatch,
    showCaption,
    showFailure,
  });

  useSharedCamera(controller, camera.sharedTrack);
  useMarkTracking({
    isSessionActive: isSessionActive(state),
    cameraTrack: camera.sharedTrack,
    settings,
    videoElementRef,
  });

  function toggleSession(): void {
    if (state === "idle" || state === "error") {
      void controller.start(settings);
      return;
    }

    controller.stop();
  }

  return {
    ...camera,
    state,
    caption,
    failure,
    videoElementRef,
    audioElementRef,
    toggleSession,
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
