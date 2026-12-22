import { readSharedAudioContext } from "@/audio/context";
import { unlockAudioPlayback } from "@/audio/unlock";
import { debugLogs } from "@/debug/client";
import type { SessionActions, SessionActionsRequest } from "@/session/schema";

export function useSessionActions(request: SessionActionsRequest): SessionActions {
  const { controller, audioElementRef, settings, isSessionActive, isMuted } = request;

  function toggleSession(): void {
    if (isSessionActive) {
      controller.stop();
      return;
    }

    unlockAudioPlayback({
      audio: audioElementRef.current,
      context: readSharedAudioContext(),
      logger: debugLogs.logger("audio"),
    });
    void controller.start(settings);
  }

  function toggleMute(): void {
    controller.setMuted(!isMuted);
  }

  return { toggleSession, toggleMute };
}
