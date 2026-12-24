import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";
import { isSessionActiveIn } from "@ovr/copilot/session/machine";
import { selectSessionMessages } from "@ovr/copilot/session/messages";
import { SessionHeader } from "@ovr/ui/session/header";
import { ResumeButton } from "@ovr/ui/session/resume";

import { CameraPreview } from "@/camera/preview";
import { HandsLayer } from "@/drawing/hands/layer";
import type { BrowserSessionLaunch } from "@/session/schema";
import { SessionDock } from "@/session/dock";
import { useSession } from "@/session/use";
import { SolidLayer } from "@/drawing/solid/layer";

export type SessionScreenProps = {
  provider: Provider;
  apiKey: string;
  language: string;
  launch: BrowserSessionLaunch;
  onClose: () => void;
};

export function SessionScreen(props: SessionScreenProps): ReactElement {
  const { provider, apiKey, language } = props;
  const session = useSession({ provider, apiKey, language }, props.launch);
  const messages = selectSessionMessages(language);

  function closeSession(): void {
    session.stopSession();
    props.onClose();
  }

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <CameraPreview
        isEnabled={session.isCameraEnabled}
        isMirrored={session.isMirrored}
        room={session.room}
        isResting={session.isCameraPaused}
        choice={session.cameraChoice}
        startedCamera={props.launch.camera}
        onTrackChange={session.updateCameraTrack}
        onStatusChange={session.reportCameraStatus}
        videoElementRef={session.videoElementRef}
      >
        <SolidLayer
          videoElementRef={session.videoElementRef}
          isSessionActive={isSessionActiveIn(session.state)}
          isMirrored={session.isMirrored}
        />
        <HandsLayer videoElementRef={session.videoElementRef} isMirrored={session.isMirrored} />
      </CameraPreview>

      {session.isCameraPaused && (
        <ResumeButton label={messages.resume} onPress={session.resumeCamera} />
      )}

      <SessionHeader label={messages.close} onClose={closeSession} />

      <SessionDock session={session} provider={provider} language={language} />
    </main>
  );
}
