import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { OfflineNotice } from "@/offline/notice";
import { SessionCaption } from "@/session/caption";
import { FlipButton } from "@/session/flip";
import { LookButton } from "@/session/look";
import type { SessionState } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";
import { MuteButton } from "@/session/mute";
import { TalkButton } from "@/session/talk";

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
  onToggleListening: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onResumeCamera: () => void;
  onSwitchCamera: () => void;
};

export function SessionControls(props: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(props.language);
  const caption = props.caption === "" ? messages.state[props.state] : props.caption;
  const isMicrophoneLive = props.state !== "idle" && props.state !== "error";
  const isLooking = props.isCameraEnabled && !props.isCameraPaused;
  const cameraLabel = !isLooking
    ? messages.camera.disabled
    : props.hasCamera
      ? messages.camera.enabled
      : messages.camera.unavailable;
  const notice = props.isMuted
    ? messages.mute.notice
    : props.isCameraPaused
      ? messages.camera.paused
      : props.notice;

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

        <div className="grid grid-cols-[3rem_3rem_5rem_3rem_3rem] items-center gap-3 sm:gap-4">
          <span aria-hidden="true" />
          {isMicrophoneLive ? (
            <MuteButton
              isMuted={props.isMuted}
              label={props.isMuted ? messages.mute.unmute : messages.mute.mute}
              onPress={props.onToggleMute}
            />
          ) : (
            <span aria-hidden="true" />
          )}
          <TalkButton
            state={props.state}
            label={messages.microphone[props.state]}
            onPress={props.onToggleListening}
          />
          <LookButton
            isLooking={isLooking}
            label={cameraLabel}
            onPress={props.isCameraPaused ? props.onResumeCamera : props.onToggleCamera}
          />
          {props.canSwitchCamera && props.isCameraEnabled && (
            <FlipButton
              isBusy={props.isCameraStarting}
              label={messages.camera.switch}
              onPress={props.onSwitchCamera}
            />
          )}
        </div>
      </div>
    </section>
  );
}
