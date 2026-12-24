import type { ReactElement } from "react";

import { RoomButton } from "@/room/button";
import type { SessionControlsProps } from "@/session/controls";
import { FlipButton } from "@/session/flip";
import { LookButton } from "@/session/look";
import { isSessionActiveIn } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";
import { MuteButton } from "@/session/mute";
import { TalkButton } from "@/session/talk";

export function ControlRow(props: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(props.language);
  const isMuteVisible = isSessionActiveIn(props.state);

  return (
    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-4">
      <div className="flex items-center justify-end gap-3 sm:gap-4">
        {props.room.isSupported && props.isCameraEnabled && (
          <RoomButton room={props.room} language={props.language} />
        )}
        {isMuteVisible && (
          <MuteButton
            isMuted={props.isMuted}
            label={props.isMuted ? messages.mute.unmute : messages.mute.mute}
            onPress={props.onToggleMute}
          />
        )}
      </div>
      <TalkButton
        state={props.state}
        label={messages.microphone[props.state]}
        onPress={props.onToggleListening}
      />
      <div className="flex items-center justify-start gap-3 sm:gap-4">
        <CameraButtons {...props} />
      </div>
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
