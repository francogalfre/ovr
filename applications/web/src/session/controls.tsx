import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";
import { SessionCaption } from "@ovr/ui/session/caption";
import type { SessionState } from "@ovr/copilot/session/machine";
import { selectSessionMessages } from "@ovr/copilot/session/messages";
import { RetryButton } from "@ovr/ui/session/retry";

import { OfflineNotice } from "@/offline/notice";
import { ControlRow } from "@/session/row";
import { SessionStatus } from "@/session/status";

export type SessionControlsProps = {
  state: SessionState;
  error: string;
  notice: string;
  isSendingVideo: boolean;
  isCameraPaused: boolean;
  isCameraEnabled: boolean;
  isCameraStarting: boolean;
  canSwitchCamera: boolean;
  isMuted: boolean;
  isOnline: boolean;
  language: string;
  provider: Provider;
  onToggleMute: () => void;
  onSwitchCamera: () => void;
  onRetry: () => void;
};

export function SessionControls(props: SessionControlsProps): ReactElement {
  return (
    <section className="pointer-events-none absolute inset-0 flex flex-col justify-end pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col items-center gap-3 sm:gap-4">
        <OfflineNotice
          isOnline={props.isOnline}
          language={props.language}
          provider={props.provider}
        />
        <SessionCaption text={props.error || props.notice} />
        {props.state === "error" && (
          <RetryButton
            label={selectSessionMessages(props.language).retry}
            onPress={props.onRetry}
          />
        )}
        <SessionStatus {...props} />
        <ControlRow {...props} />
      </div>
    </section>
  );
}
