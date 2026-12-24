import { createRef, useEffect, useReducer, useState } from "react";

import { roomStore } from "@/room/store";
import { useRoomMode } from "@/room/use/mode";
import { useSessionActions } from "@/session/actions";
import { createBrowserSessionDependencies } from "@/session/browser";
import { useSessionCamera } from "@/session/camera";
import { createSessionController } from "@/session/controller";
import { INITIAL_SESSION_STATE, isSessionActiveIn, transitionSession } from "@/session/machine";
import type { SessionState } from "@/session/machine";
import { useCameraSharing } from "@/session/sharing";
import { useSessionEffects } from "@/session/effects";
import type {
  ReportingPorts,
  Session,
  SessionFailure,
  SessionSettings,
  SessionCamera,
  SessionController,
} from "@/session/schema";

export function useSession(settings: SessionSettings): Session {
  const { state, caption, failure, isMuted, ...reportPorts } = useSessionReport();
  const isSessionActive = isSessionActiveIn(state);
  const { camera, sharing } = useLookingCamera(state);
  const { controller, videoElementRef, audioElementRef } = useSessionController({
    ...reportPorts,
    recordActivity: sharing.recordActivity,
    readCameraGeneration: camera.readCameraGeneration,
    isCameraStarting: camera.isCameraStarting,
  });

  useSessionEffects({
    controller,
    isSessionActive,
    cameraTrack: sharing.sharedTrack,
    openCameraTrack: camera.cameraTrack,
    settings,
    videoElementRef,
  });

  const actions = useSessionActions({
    controller,
    audioElementRef,
    settings,
    isSessionActive,
    isMuted,
  });

  const room = useRoomMode({
    releaseCamera: () => {
      controller.shareCamera(null);
      camera.releaseCamera();
    },
  });

  return {
    ...camera,
    room,
    isMirrored: !room.isOn && camera.isMirrored,
    canSwitchCamera: !room.isOn && camera.canSwitchCamera,
    toggleCamera: () => {
      roomStore.turnOff();
      camera.toggleCamera();
    },
    sharedTrack: sharing.sharedTrack,
    isCameraPaused: sharing.isCameraPaused,
    resumeCamera: sharing.recordActivity,
    switchCamera: createCameraSwitch(controller, camera),
    state,
    caption,
    failure,
    isMuted,
    videoElementRef,
    audioElementRef,
    ...actions,
  };
}

function createCameraSwitch(controller: SessionController, camera: SessionCamera): () => void {
  return function switchCamera(): void {
    controller.shareCamera(null);
    camera.switchCamera();
  };
}

function useLookingCamera(state: SessionState) {
  const camera = useSessionCamera();
  const sharing = useCameraSharing({
    track: camera.cameraTrack,
    isCameraEnabled: camera.isCameraEnabled,
    isSessionActive: isSessionActiveIn(state),
    isSpeaking: state === "speaking",
    isCameraInterrupted: camera.isCameraInterrupted,
  });

  return { camera, sharing };
}

function useSessionReport() {
  const [state, dispatch] = useReducer(transitionSession, INITIAL_SESSION_STATE);
  const [caption, showCaption] = useState("");
  const [failure, showFailure] = useState<SessionFailure | null>(null);

  const [isMuted, showMuted] = useState(false);

  return { state, dispatch, caption, showCaption, failure, showFailure, isMuted, showMuted };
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
