import type { ReactElement } from "react";

import { ConnectingDots } from "@ovr/ui/session/dots";
import { LiveIndicator } from "@ovr/ui/session/indicator";
import { selectSessionMessages } from "@ovr/copilot/session/messages";

import type { SessionControlsProps } from "@/session/controls";

export function SessionStatus(props: SessionControlsProps): ReactElement | null {
  const messages = selectSessionMessages(props.language);

  if (props.state === "connecting") {
    return <ConnectingDots label={messages.connecting} />;
  }

  const isConnected = props.state === "listening" || props.state === "speaking";

  if (!isConnected || (props.isMuted && !props.isSendingVideo)) {
    return null;
  }

  return (
    <LiveIndicator
      label={messages.sending}
      isSpeaking={props.state === "speaking"}
      isVideoPaused={props.isCameraPaused}
    />
  );
}
