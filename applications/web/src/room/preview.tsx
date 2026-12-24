import { useRef } from "react";
import type { ReactElement } from "react";

import { useRoomConnection } from "@/room/connection";
import { RoomLayer } from "@/room/layer";
import type { RoomPreviewProps } from "@/room/load";

export function RoomPreview(props: RoomPreviewProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useRoomConnection({
    isOpen: props.isEnabled,
    isResting: props.isResting,
    canvasRef,
    videoElementRef: props.videoElementRef,
    onTrackChange: props.onTrackChange,
    onStatusChange: props.onStatusChange,
  });

  return <RoomLayer canvasRef={canvasRef} />;
}
