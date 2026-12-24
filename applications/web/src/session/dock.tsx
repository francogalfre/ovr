import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { selectCameraMessage } from "@/camera/messages";
import { browserConnection } from "@/offline/connection";
import { useOnline } from "@/offline/use";
import { selectRoomMessage } from "@/room/messages";
import { SessionControls } from "@/session/controls";
import { selectSessionMessages } from "@/session/messages";
import type { Session } from "@/session/schema";

export type SessionDockProps = {
  session: Session;
  provider: Provider;
  language: string;
};

export function SessionDock({ session, provider, language }: SessionDockProps): ReactElement {
  const isOnline = useOnline(browserConnection);
  const messages = selectSessionMessages(language);
  const caption = session.failure === null ? session.caption : messages.failures[session.failure];

  return (
    <SessionControls
      state={session.state}
      caption={caption}
      notice={selectCameraNotice(session, language)}
      isCameraEnabled={session.isCameraEnabled}
      isCameraPaused={session.isCameraPaused}
      isCameraStarting={session.cameraStatus === "starting"}
      hasCamera={session.hasCamera}
      canSwitchCamera={session.canSwitchCamera}
      isMuted={session.isMuted}
      isOnline={isOnline}
      language={language}
      provider={provider}
      room={session.room}
      onToggleListening={session.toggleSession}
      onToggleMute={session.toggleMute}
      onToggleCamera={session.toggleCamera}
      onResumeCamera={session.resumeCamera}
      onSwitchCamera={session.switchCamera}
    />
  );
}

function selectCameraNotice(session: Session, language: string): string {
  if (!session.isCameraEnabled) {
    return "";
  }

  const roomNotice = selectRoomMessage(session.room, language);

  if (roomNotice !== "") {
    return roomNotice;
  }

  if (session.hasSwitchFailed) {
    return selectCameraMessage("switchFailed", language);
  }

  if (session.isCameraInterrupted) {
    return selectCameraMessage("interrupted", language);
  }

  return selectCameraMessage(session.cameraStatus, language);
}
