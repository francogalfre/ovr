import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { CameraPreview } from "@/camera/preview";
import { debugLogs } from "@/debug/client";
import { TaskIndicator } from "@/guide/indicator";
import { taskStore } from "@/guide/store";
import { keyStore } from "@/key/store";
import { memoryPorts } from "@/memory/client";
import type { LanguageChoice } from "@/preference/schema";
import { SessionDock } from "@/session/dock";
import { SessionHeader } from "@/session/header";
import { isSessionActiveIn } from "@/session/machine";
import type { BrowserSessionLaunch } from "@/session/schema";
import { useSession } from "@/session/use";
import { SolidLayer } from "@/solid/layer";

export type SessionScreenProps = {
  provider: Provider;
  apiKey: string;
  language: string;
  launch: BrowserSessionLaunch;
  onProviderChange: (provider: Provider) => void;
  onLanguageChange: (language: LanguageChoice) => void;
};

export function SessionScreen(props: SessionScreenProps): ReactElement {
  const { provider, apiKey, language } = props;
  const session = useSession({ provider, apiKey, language }, props.launch);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-umbra text-corona">
      <CameraPreview
        isEnabled={session.isCameraEnabled}
        isMirrored={session.isMirrored}
        isRoom={session.room.isOn}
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
      </CameraPreview>

      <TaskIndicator store={taskStore} language={language} />

      <SessionHeader
        provider={provider}
        language={language}
        keyStore={keyStore}
        logs={debugLogs}
        memory={memoryPorts}
        hasRoomMode={session.room.isSupported}
        onProviderChange={props.onProviderChange}
        onLanguageChange={props.onLanguageChange}
      />

      <SessionDock session={session} provider={provider} language={language} />
    </main>
  );
}
