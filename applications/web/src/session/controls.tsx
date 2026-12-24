import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { OfflineNotice } from "@/offline/notice";
import { SessionCaption } from "@/session/caption";
import type { SessionState } from "@/session/machine";
import { ControlRow } from "@/session/row";

export type SessionControlsProps = {
  state: SessionState;
  error: string;
  isCameraEnabled: boolean;
  isCameraStarting: boolean;
  canSwitchCamera: boolean;
  isMuted: boolean;
  isOnline: boolean;
  language: string;
  provider: Provider;
  onToggleMute: () => void;
  onSwitchCamera: () => void;
};

export function SessionControls(props: SessionControlsProps): ReactElement {
  return (
    <section className="pointer-events-none absolute inset-0 flex flex-col justify-end pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:pb-6">
      <div className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col items-center gap-3 sm:gap-4">
        <OfflineNotice
          isOnline={props.isOnline}
          language={props.language}
          provider={props.provider}
        />
        <SessionCaption text={props.error} />
        <ControlRow {...props} />
      </div>
    </section>
  );
}
