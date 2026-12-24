import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";

import type { RoomState } from "@ovr/drawing/room/state";

import { readRoomKeeper } from "@/room/conversation";
import type { RoomModeRequest } from "@/room/schema/state";
import { roomStore } from "@/room/store";

export function useRoomMode({ releaseCamera }: RoomModeRequest): RoomState {
  const state = useSyncExternalStore(roomStore.subscribe, roomStore.getState);

  useReleaseOnLeave(state.isOn, releaseCamera);
  useEndWithScreen();

  return state;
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
}

function useEndWithScreen(): void {
  const isMounted = useRef(false);

  useEffect(function endRoomWithScreen() {
    isMounted.current = true;

    return () => {
      isMounted.current = false;
      queueMicrotask(() => {
        if (!isMounted.current) {
          readRoomKeeper().end();
        }
      });
    };
  }, []);
}
