import { useEffect, useEffectEvent } from "react";

import { roomStore } from "@/room/store";

export function useReleaseOnLeave(isOn: boolean, releaseCamera: () => void): void {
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
