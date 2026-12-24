import { useEffect, useRef } from "react";

import type { CameraPreviewProps } from "@/camera/preview";
import { openCameraPreview } from "@/camera/session";

export type CameraConnectionProps = Pick<
  CameraPreviewProps,
  "isEnabled" | "choice" | "startedCamera" | "onTrackChange" | "onStatusChange" | "videoElementRef"
> & {
  isRoom: boolean;
};

export function useCameraConnection(props: CameraConnectionProps): void {
  const { isEnabled, isRoom, choice, onTrackChange, onStatusChange, videoElementRef } = props;
  const startedCameraReference = useRef(props.startedCamera ?? null);

  useEffect(
    function connectCameraToVideo() {
      const videoElement = videoElementRef.current;

      if (isRoom) {
        return;
      }

      if (!isEnabled) {
        onTrackChange(null);
        return;
      }

      const startedCamera = startedCameraReference.current;
      startedCameraReference.current = null;

      const closePreview = openCameraPreview<MediaStream>({
        mediaDevices: window.isSecureContext ? navigator.mediaDevices : undefined,
        choice,
        startedCamera,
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
    [isEnabled, isRoom, choice, onTrackChange, onStatusChange, videoElementRef],
  );
}
