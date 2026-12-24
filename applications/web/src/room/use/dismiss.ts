import { useEffect } from "react";

import { SWITCH_FAILURE_NOTICE_IN_MILLISECONDS } from "@/camera/limits";
import { roomStore } from "@/room/store";

export function useDismissedFailure(hasFailed: boolean): void {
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
