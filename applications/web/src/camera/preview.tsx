import type { ReactElement, ReactNode, RefObject } from "react";

import type { CameraChoice, CameraStatus } from "@/camera/schema";
import { useCameraConnection } from "@/camera/connection";
import { DrawingCanvas } from "@/overlay/canvas";
import { drawingStore } from "@/overlay/store";

export type CameraPreviewProps = {
  isEnabled: boolean;
  isMirrored: boolean;
  choice: CameraChoice;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  children?: ReactNode;
};

export function CameraPreview(props: CameraPreviewProps): ReactElement {
  const { videoElementRef } = props;

  useCameraConnection(props);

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

      {props.children}

      <DrawingCanvas
        videoElement={videoElementRef}
        drawingStore={drawingStore}
        isMirrored={props.isMirrored}
      />
    </section>
  );
}
