import type { ReactElement } from "react";

import { FlipButton } from "@ovr/ui/session/flip";
import { isSessionActiveIn } from "@ovr/copilot/session/machine";
import { selectSessionMessages } from "@ovr/copilot/session/messages";
import { MuteButton } from "@ovr/ui/session/mute";

import type { SessionControlsProps } from "@/session/controls";

export function ControlRow(props: SessionControlsProps): ReactElement {
  const messages = selectSessionMessages(props.language);
  const isMuteVisible = isSessionActiveIn(props.state);

  return (
    <div className="flex w-full items-center justify-center gap-6">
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
