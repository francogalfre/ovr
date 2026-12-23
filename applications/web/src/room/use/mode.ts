import { useState, useSyncExternalStore } from "react";

import { debugLogs } from "@/debug/client";
import { requestMotionPermission } from "@/room/motion";
import type { RoomControls, RoomModeRequest } from "@/room/schema/state";
import { roomStore } from "@/room/store";
import { canRunRoom } from "@/room/support";
import { useDismissedFailure } from "@/room/use/dismiss";
import { enterRoom } from "@/room/use/enter";
import { useReleaseOnLeave } from "@/room/use/leave";

export function useRoomMode({ releaseCamera }: RoomModeRequest): RoomControls {
  const state = useSyncExternalStore(roomStore.subscribe, roomStore.getState);
  const logger = debugLogs.logger("room");
  const [isSupported] = useState(() => canRunRoom(window, logger));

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

      void enterRoom({
        store: roomStore,
        releaseCamera,
        requestPermission: () =>
          requestMotionPermission([DeviceMotionEvent, DeviceOrientationEvent], logger),
        logger,
      });
    },
  };
}
