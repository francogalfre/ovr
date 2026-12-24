import type { ReactElement } from "react";

import type { SessionControlsProps } from "@/session/controls";
import { FlipButton } from "@/session/flip";
import { isSessionActiveIn } from "@/session/machine";
import { selectSessionMessages } from "@/session/messages";
import { MuteButton } from "@/session/mute";

export function ControlRow(props: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(props.language);
  const isMuteVisible = isSessionActiveIn(props.state);

  return (
    <div className="flex w-full items-center justify-center gap-3 sm:gap-4">
      {isMuteVisible && (
        <MuteButton
          isMuted={props.isMuted}
          label={props.isMuted ? messages.mute.unmute : messages.mute.mute}
          onPress={props.onToggleMute}
        />
      )}
      {props.canSwitchCamera && props.isCameraEnabled && (
        <FlipButton
          isBusy={props.isCameraStarting}
          label={messages.camera.switch}
          onPress={props.onSwitchCamera}
        />
      )}
    </div>
  );
}
