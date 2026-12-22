import { useEffect, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";

import { selectCameraMessage } from "@/camera/messages";
import type { CameraStatus } from "@/camera/schema";
import { openCameraPreview } from "@/camera/session";
import { DrawingCanvas } from "@/overlay/canvas";
import { drawingStore } from "@/overlay/store";

export type CameraPreviewProps = {
  isEnabled: boolean;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  language: string;
  children?: ReactNode;
};

export function CameraPreview({
  isEnabled,
  onTrackChange,
  videoElementRef,
  language,
  children,
}: CameraPreviewProps): ReactElement {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("starting");

  useEffect(
    function connectCameraToVideo() {
      const videoElement = videoElementRef.current;

      if (!isEnabled) {
        onTrackChange(null);
        return;
      }

      const closePreview = openCameraPreview({
        mediaDevices: navigator.mediaDevices,
        facing: "user",
        showStream: (stream: MediaStream) => {
          if (videoElement !== null) {
            videoElement.srcObject = stream;
          }

          onTrackChange(stream.getVideoTracks()[0] ?? null);
        },
        reportStatus: setCameraStatus,
      });

      return () => {
        closePreview();
        if (videoElement !== null) {
          videoElement.srcObject = null;
        }
        onTrackChange(null);
      };
    },
    [isEnabled, onTrackChange, videoElementRef],
  );

  return (
    <section className="absolute inset-0">
      <video
        ref={videoElementRef}
        autoPlay
        muted
        playsInline
        className="size-full -scale-x-100 object-cover"
      />

      {children}

      <DrawingCanvas videoElement={videoElementRef} drawingStore={drawingStore} isMirrored />

      {isEnabled && cameraStatus !== "live" && (
        <p role="status" className="absolute inset-x-0 bottom-12 px-6 text-center text-gris">
          {selectCameraMessage(cameraStatus, language)}
        </p>
      )}
    </section>
  );
}
