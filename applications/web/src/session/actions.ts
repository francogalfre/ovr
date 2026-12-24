import type { SessionActions, SessionActionsRequest } from "@/session/schema";

export function useSessionActions(request: SessionActionsRequest): SessionActions {
  const { controller, isMuted } = request;

  function stopSession(): void {
    controller.stop();
  }

  function toggleMute(): void {
    controller.setMuted(!isMuted);
  }

  return { stopSession, toggleMute };
}
