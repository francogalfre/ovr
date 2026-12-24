import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";
import { selectSessionMessages } from "@ovr/copilot/session/messages";

import { selectCameraMessage } from "@/camera/messages";
import { browserConnection } from "@/offline/connection";
import { useOnline } from "@/offline/use";
import { SessionControls } from "@/session/controls";
import type { Session } from "@/session/schema";

export type SessionDockProps = {
  session: Session;
  provider: Provider;
  language: string;
};

export function SessionDock({ session, provider, language }: SessionDockProps): ReactElement {
  const isOnline = useOnline(browserConnection);

  return (
    <SessionControls
      state={session.state}
      error={selectError(session, language, isOnline)}
      notice={session.notice}
      isSendingVideo={session.sharedTrack !== null}
      isCameraPaused={session.isCameraPaused}
      isCameraEnabled={session.isCameraEnabled}
      isCameraStarting={session.cameraStatus === "starting"}
      canSwitchCamera={session.canSwitchCamera}
      isMuted={session.isMuted}
      isOnline={isOnline}
      language={language}
      provider={provider}
      onToggleMute={session.toggleMute}
      onSwitchCamera={session.switchCamera}
      onRetry={session.retrySession}
    />
  );
}

function selectError(session: Session, language: string, isOnline: boolean): string {
  const messages = selectSessionMessages(language);

  if (session.failure === "unreachable" && !isOnline) {
    return "";
  }

  if (session.failure !== null) {
    return messages.failures[session.failure];
  }

  if (session.state === "error") {
    return messages.failures.generic;
  }

  if (!session.isCameraEnabled) {
    return "";
  }

  if (session.hasSwitchFailed) {
    return selectCameraMessage("switchFailed", language);
  }

  if (session.isCameraInterrupted) {
    return selectCameraMessage("interrupted", language);
  }

  switch (session.cameraStatus) {
    case "denied":
    case "failed":
    case "missing":
    case "insecure":
      return selectCameraMessage(session.cameraStatus, language);
    default:
      return "";
  }
}
