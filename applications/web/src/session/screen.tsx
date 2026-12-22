import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { CameraPreview } from "@/camera/preview";
import { debugLogs } from "@/debug/client";
import { keyStore } from "@/key/store";
import type { LanguageChoice } from "@/preference/schema";
import { SessionControls } from "@/session/controls";
import { SessionHeader } from "@/session/header";
import { selectSessionMessages } from "@/session/messages";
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
  const messages = selectSessionMessages(language);
  const caption = session.failure === null ? session.caption : messages.failures[session.failure];

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <audio ref={session.audioElementRef} autoPlay playsInline className="sr-only" />
      <CameraPreview
        isEnabled={session.isCameraEnabled}
        onTrackChange={session.updateCameraTrack}
        videoElementRef={session.videoElementRef}
        language={language}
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
        isCameraEnabled={session.isCameraEnabled}
        hasCamera={session.hasCamera}
        language={language}
        onToggleListening={session.toggleSession}
        onToggleCamera={session.toggleCamera}
      />
    </main>
  );
}
