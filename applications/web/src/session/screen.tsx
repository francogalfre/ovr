import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { selectCameraMessage } from "@/camera/messages";
import { CameraPreview } from "@/camera/preview";
import { debugLogs } from "@/debug/client";
import { keyStore } from "@/key/store";
import { browserConnection } from "@/offline/connection";
import { useOnline } from "@/offline/use";
import type { LanguageChoice } from "@/preference/schema";
import { SessionControls } from "@/session/controls";
import { SessionHeader } from "@/session/header";
import { selectSessionMessages } from "@/session/messages";
import type { Session } from "@/session/schema";
import { useSession } from "@/session/use";

export type SessionScreenProps = {
  provider: Provider;
  apiKey: string;
  language: string;
  onProviderChange: (provider: Provider) => void;
  onLanguageChange: (language: LanguageChoice) => void;
};

export function SessionScreen(props: SessionScreenProps): ReactElement {
  const { provider, apiKey, language } = props;
  const session = useSession({ provider, apiKey, language });
  const isOnline = useOnline(browserConnection);
  const messages = selectSessionMessages(language);
  const caption = session.failure === null ? session.caption : messages.failures[session.failure];

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <audio ref={session.audioElementRef} autoPlay playsInline className="sr-only" />
      <CameraPreview
        isEnabled={session.isCameraEnabled}
        isMirrored={session.isMirrored}
        choice={session.cameraChoice}
        onTrackChange={session.updateCameraTrack}
        onStatusChange={session.reportCameraStatus}
        videoElementRef={session.videoElementRef}
      />

      <SessionHeader
        provider={provider}
        language={language}
        keyStore={keyStore}
        logs={debugLogs}
        onProviderChange={props.onProviderChange}
        onLanguageChange={props.onLanguageChange}
      />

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
        onToggleListening={session.toggleSession}
        onToggleMute={session.toggleMute}
        onToggleCamera={session.toggleCamera}
        onResumeCamera={session.resumeCamera}
        onSwitchCamera={session.switchCamera}
      />
    </main>
  );
}

function selectCameraNotice(session: Session, language: string): string {
  if (!session.isCameraEnabled) {
    return "";
  }

  if (session.hasSwitchFailed) {
    return selectCameraMessage("switchFailed", language);
  }

  return selectCameraMessage(session.cameraStatus, language);
}
