import { useState } from "react";

import { unlockAudioPlayback } from "@/audio/unlock";
import { debugLogs } from "@/debug/client";
import type { SessionActions, SessionActionsRequest } from "@/session/schema";

export function useSessionActions(request: SessionActionsRequest): SessionActions {
  const { controller, audioElementRef, settings, isSessionActive } = request;
  const [isMuted, setIsMuted] = useState(false);

  function toggleSession(): void {
    if (isSessionActive) {
      controller.stop();
      return;
    }

    setIsMuted(false);
    unlockAudioPlayback(audioElementRef.current, debugLogs.logger("audio"));
    void controller.start(settings);
  }

  function toggleMute(): void {
    controller.setMuted(!isMuted);
    setIsMuted(!isMuted);
  }

  return { isMuted: isSessionActive && isMuted, toggleSession, toggleMute };
}
