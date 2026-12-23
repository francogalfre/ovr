import { useEffect, useEffectEvent, useState, useSyncExternalStore } from "react";

import { SWITCH_FAILURE_NOTICE_IN_MILLISECONDS } from "@/camera/limits";
import { requestMotionPermission } from "@/room/motion";
import type { RoomControls, RoomModeRequest } from "@/room/schema";
import { roomStore } from "@/room/store";
import { canRunRoom } from "@/room/support";

export function useRoomMode({ releaseCamera }: RoomModeRequest): RoomControls {
  const state = useSyncExternalStore(roomStore.subscribe, roomStore.getState);
  const [isSupported] = useState(() => canRunRoom(window));

  useReleaseOnLeave(state.isOn, releaseCamera);
  useDismissedFailure(state.failure !== null);

  return {
    ...state,
    isSupported,
    toggle: () => {
      if (state.isOn) {
        roomStore.turnOff();
        return;
      }

      void enterRoom(releaseCamera);
    },
  };
}

async function enterRoom(releaseCamera: () => void): Promise<void> {
  const isAllowed = await requestMotionPermission([DeviceMotionEvent, DeviceOrientationEvent]);

  if (!isAllowed) {
    roomStore.turnOff("denied");
    return;
  }

  if (roomStore.getState().isOn) {
    return;
  }

  releaseCamera();
  roomStore.turnOn();
}

function useReleaseOnLeave(isOn: boolean, releaseCamera: () => void): void {
  const release = useEffectEvent(releaseCamera);

  useEffect(
    function releaseRoomCameraOnLeave() {
      if (isOn) {
        return () => release();
      }
    },
    [isOn],
  );

  useEffect(function closeRoomWithScreen() {
    return () => roomStore.turnOff();
  }, []);
}

function useDismissedFailure(hasFailed: boolean): void {
  useEffect(
    function hideRoomFailureAfterAWhile() {
      if (!hasFailed) {
        return;
      }

      const timerId = window.setTimeout(
        () => roomStore.turnOff(),
        SWITCH_FAILURE_NOTICE_IN_MILLISECONDS,
      );

      return () => window.clearTimeout(timerId);
    },
    [hasFailed],
  );
}
