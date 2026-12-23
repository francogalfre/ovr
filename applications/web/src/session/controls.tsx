import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { OfflineNotice } from "@/offline/notice";
import type { RoomControls } from "@/room/schema/state";
import { SessionCaption } from "@/session/caption";
import type { SessionState } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";
import { ControlRow } from "@/session/row";

export type SessionControlsProps = {
  state: SessionState;
  caption: string;
  notice: string;
  isCameraEnabled: boolean;
  isCameraPaused: boolean;
  isCameraStarting: boolean;
  hasCamera: boolean;
  canSwitchCamera: boolean;
  isMuted: boolean;
  isOnline: boolean;
  language: string;
  provider: Provider;
  room: RoomControls;
  onToggleListening: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onResumeCamera: () => void;
  onSwitchCamera: () => void;
};

export function SessionControls(props: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(props.language);
  const caption = props.caption === "" ? messages.state[props.state] : props.caption;
  const notice = selectNotice(props);

  return (
    <section className="pointer-events-none absolute inset-0 flex flex-col justify-end pt-6 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] sm:pb-6">
      <div className="pointer-events-auto mx-auto flex w-full max-w-xl flex-col items-center gap-3 sm:gap-4">
        <OfflineNotice
          isOnline={props.isOnline}
          language={props.language}
          provider={props.provider}
        />
        {notice !== "" && (
          <p role="status" className="rounded-md bg-umbra/70 px-4 py-2 text-center text-sm">
            {notice}
          </p>
        )}
        <SessionCaption text={caption} />

        <ControlRow {...props} />
      </div>
    </section>
  );
}

function selectNotice(props: SessionControlsProps): string {
  const messages = selectSessionMessages(props.language);

  if (props.isMuted) {
    return messages.mute.notice;
  }

  return props.isCameraPaused ? messages.camera.paused : props.notice;
}
