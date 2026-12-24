import { createRef, useEffect, useReducer, useState } from "react";

import { readSharedAudioContext } from "@ovr/copilot/audio/context";
import { readAudioPlayer } from "@ovr/copilot/audio/player";
import { unlockAudioPlayback } from "@ovr/copilot/audio/unlock";
import { debugLogs } from "@ovr/copilot/debug/client";
import { createSessionController } from "@ovr/copilot/session/controller";
import {
  INITIAL_SESSION_STATE,
  isSessionActiveIn,
  transitionSession,
} from "@ovr/copilot/session/machine";
import type { SessionState } from "@ovr/copilot/session/machine";
import type {
  SessionFailure,
  SessionSettings,
  SessionController,
} from "@ovr/copilot/session/schema";

import { readRoomKeeper } from "@/room/conversation";
import { useRoomMode } from "@/room/use/mode";
import { useSessionActions } from "@/session/actions";
import { createBrowserSessionDependencies } from "@/session/browser";
import { useSessionCamera } from "@/session/camera";
import { createNoticeBoard } from "@/session/notice";
import { useCameraSharing } from "@/session/sharing";
import { useSessionEffects } from "@/session/effects";
import { BROWSER_TIMERS } from "@/session/timers";
import type {
  BrowserSessionLaunch,
  ReportingPorts,
  Session,
  SessionCamera,
} from "@/session/schema";

export function useSession(settings: SessionSettings, launch: BrowserSessionLaunch): Session {
  const { state, notice, failure, isMuted, ...reportPorts } = useSessionReport();
  const isSessionActive = isSessionActiveIn(state);
  const { camera, sharing } = useLookingCamera(state);
  const [audio] = useState(() => readAudioPlayer());
  const [initialSettings] = useState(() => settings);
  const { controller, videoElementRef } = useSessionController(
    {
      ...reportPorts,
      recordActivity: sharing.recordActivity,
      readCameraGeneration: camera.readCameraGeneration,
      isCameraStarting: camera.isCameraStarting,
    },
    audio,
    launch,
  );

  useSessionEffects({
    controller,
    isSessionActive,
    cameraTrack: sharing.sharedTrack,
    openCameraTrack: camera.cameraTrack,
    settings,
    videoElementRef,
  });

  useEffect(
    function startLaunchedConversation() {
      let isCancelled = false;

      queueMicrotask(() => {
        if (!isCancelled) {
          void controller.start(initialSettings);
        }
      });

      return () => {
        isCancelled = true;
      };
    },
    [controller, initialSettings],
  );

  const actions = useSessionActions({
    controller,
    isMuted,
  });

  useReturnToRoom(camera);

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
    toggleCamera: () => {
      readRoomKeeper().want(!camera.isCameraEnabled && camera.cameraChoice.facing !== "user");
      camera.toggleCamera();
    },
    sharedTrack: sharing.sharedTrack,
    isCameraPaused: sharing.isCameraPaused,
    resumeCamera: sharing.recordActivity,
    switchCamera: createCameraSwitch(controller, camera),
    state,
    notice,
    retrySession: createRetry(controller, audio, initialSettings),
    failure,
    isMuted,
    videoElementRef,
    ...actions,
  };
}

function useReturnToRoom({ hasSwitchFailed, cameraChoice }: SessionCamera): void {
  useEffect(
    function enterRoomAgainAfterAFailedFlip() {
      if (hasSwitchFailed) {
        readRoomKeeper().want(cameraChoice.facing === "environment");
      }
    },
    [hasSwitchFailed, cameraChoice],
  );
}

function createRetry(
  controller: SessionController,
  audio: HTMLAudioElement,
  settings: SessionSettings,
): () => void {
  return function retrySession(): void {
    unlockAudioPlayback({
      audio,
      context: readSharedAudioContext(),
      logger: debugLogs.logger("audio"),
    });
    void controller.start(settings);
  };
}

function createCameraSwitch(controller: SessionController, camera: SessionCamera): () => void {
  return function switchCamera(): void {
    controller.shareCamera(null);
    camera.switchCamera((next) => readRoomKeeper().want(next.facing === "environment"));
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
  const [notice, setNotice] = useState("");
  const [showNotice] = useState(() =>
    createNoticeBoard({ timers: BROWSER_TIMERS, show: setNotice }),
  );
  const [failure, showFailure] = useState<SessionFailure | null>(null);

  const [isMuted, showMuted] = useState(false);

  return { state, dispatch, notice, showNotice, failure, showFailure, isMuted, showMuted };
}

function useSessionController(
  ports: ReportingPorts,
  audio: HTMLAudioElement,
  launch: BrowserSessionLaunch,
) {
  const [videoHandle] = useState(() => createRef<HTMLVideoElement>());
  const [controller] = useState(() =>
    createSessionController(
      createBrowserSessionDependencies(
        {
          ...ports,
          readAudioElement: () => audio,
          readVideoElement: () => videoHandle.current,
        },
        launch,
      ),
    ),
  );

  useEffect(
    function releaseSessionOnUnmount() {
      return () => controller.dispose();
    },
    [controller],
  );

  return { controller, videoElementRef: videoHandle };
}
