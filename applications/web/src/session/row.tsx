import type { ReactElement } from "react";

import type { SessionControlsProps } from "@/session/controls";
import { RoomButton } from "@/room/button";
import { FlipButton } from "@/session/flip";
import { LookButton } from "@/session/look";
import { isSessionActiveIn } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";
import { MuteButton } from "@/session/mute";
import { TalkButton } from "@/session/talk";

export function ControlRow(props: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(props.language);

  return (
    <div className="grid grid-cols-[3rem_3rem_5rem_3rem_3rem] items-center gap-3 sm:gap-4">
      {props.room.isSupported && props.isCameraEnabled ? (
        <RoomButton room={props.room} language={props.language} />
      ) : (
        <span aria-hidden="true" />
      )}
      {isSessionActiveIn(props.state) ? (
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
      <CameraButtons {...props} />
    </div>
  );
}

function CameraButtons(props: SessionControlsProps): ReactElement {
  const { camera } = selectSessionMessages(props.language);
  const isLooking = props.isCameraEnabled && !props.isCameraPaused;
  const enabledLabel = props.hasCamera ? camera.enabled : camera.unavailable;

  return (
    <>
      <LookButton
        isLooking={isLooking}
        label={isLooking ? enabledLabel : camera.disabled}
        onPress={props.isCameraPaused ? props.onResumeCamera : props.onToggleCamera}
      />
      {props.canSwitchCamera && props.isCameraEnabled && (
        <FlipButton
          isBusy={props.isCameraStarting}
          label={camera.switch}
          onPress={props.onSwitchCamera}
        />
      )}
    </>
  );
}
