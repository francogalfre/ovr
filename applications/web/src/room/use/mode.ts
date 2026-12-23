import { useState, useSyncExternalStore } from "react";

import type { RoomControls, RoomModeRequest } from "@/room/schema/state";
import { roomStore } from "@/room/store";
import { canRunRoom } from "@/room/support";
import { enterRoom } from "@/room/use/enter";
import { useDismissedFailure } from "@/room/use/dismiss";
import { useReleaseOnLeave } from "@/room/use/leave";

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
