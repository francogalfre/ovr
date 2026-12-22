import { useEffect } from "react";
import type { ReactElement, RefObject } from "react";

import type { CameraChoice, CameraStatus } from "@/camera/schema";
import { openCameraPreview } from "@/camera/session";
import { DrawingCanvas } from "@/overlay/canvas";
import { drawingStore } from "@/overlay/store";

export type CameraPreviewProps = {
  isEnabled: boolean;
  isMirrored: boolean;
  choice: CameraChoice;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
  videoElementRef: RefObject<HTMLVideoElement | null>;
};

export function CameraPreview(props: CameraPreviewProps): ReactElement {
  const { isEnabled, choice, onTrackChange, onStatusChange, videoElementRef } = props;

  useEffect(
    function connectCameraToVideo() {
      const videoElement = videoElementRef.current;

      if (!isEnabled) {
        onTrackChange(null);
        return;
      }

      const closePreview = openCameraPreview({
        mediaDevices: window.isSecureContext ? navigator.mediaDevices : undefined,
        choice,
        showStream: (stream: MediaStream) => {
          if (videoElement !== null) {
            videoElement.srcObject = stream;
          }

          onTrackChange(stream.getVideoTracks()[0] ?? null);
        },
        reportStatus: onStatusChange,
      });

      return () => {
        closePreview();
        if (videoElement !== null) {
          videoElement.srcObject = null;
        }
        onTrackChange(null);
      };
    },
    [isEnabled, choice, onTrackChange, onStatusChange, videoElementRef],
  );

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

      <DrawingCanvas
        videoElement={videoElementRef}
        drawingStore={drawingStore}
        isMirrored={props.isMirrored}
      />
    </section>
  );
}
