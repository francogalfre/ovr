import { useEffect } from "react";

import { debugLogs } from "@/debug/client";
import { keepScreenAwake } from "@/session/wake";

export function useScreenAwake(isSessionActive: boolean): void {
  useEffect(
    function holdScreenDuringSession() {
      if (!isSessionActive) {
        return;
      }

      return keepScreenAwake({
        wakeLock: navigator.wakeLock,
        document,
        logger: debugLogs.logger("screen"),
      });
    },
    [isSessionActive],
  );
}
