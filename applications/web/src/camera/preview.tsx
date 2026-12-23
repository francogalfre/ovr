import { useRef } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import type { CameraChoice, CameraStatus } from "@/camera/schema";
import { useCameraConnection } from "@/camera/connection";
import { DrawingCanvas } from "@/overlay/canvas";
import { drawingStore } from "@/overlay/store";
import { useRoomConnection } from "@/room/connection";
import { RoomLayer } from "@/room/layer";

export type CameraPreviewProps = {
  isEnabled: boolean;
  isMirrored: boolean;
  isRoom: boolean;
  choice: CameraChoice;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  children?: ReactNode;
};

export function CameraPreview(props: CameraPreviewProps): ReactElement {
  const { videoElementRef } = props;

  const roomCanvasRef = useRef<HTMLCanvasElement>(null);

  useCameraConnection(props);
  useRoomConnection({
    isOpen: props.isRoom && props.isEnabled,
    canvasRef: roomCanvasRef,
    videoElementRef,
    onTrackChange: props.onTrackChange,
    onStatusChange: props.onStatusChange,
  });

  return (
    <section className="absolute inset-0">
      <video
        ref={videoElementRef}
        autoPlay
        muted
        playsInline
        data-mirrored={props.isMirrored}
        className={
          props.isMirrored ? "size-full -scale-x-100 object-cover" : "size-full object-cover"
        }
      />

      {props.isRoom && <RoomLayer canvasRef={roomCanvasRef} />}

      {props.children}

      <DrawingCanvas
        videoElement={videoElementRef}
        drawingStore={drawingStore}
        isMirrored={props.isMirrored}
      />
    </section>
  );
}
