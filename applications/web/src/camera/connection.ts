import { useEffect } from "react";

import type { CameraPreviewProps } from "@/camera/preview";
import { openCameraPreview } from "@/camera/session";

export function useCameraConnection(props: CameraPreviewProps): void {
  const { isEnabled, isRoom, choice, onTrackChange, onStatusChange, videoElementRef } = props;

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
    [isEnabled, isRoom, choice, onTrackChange, onStatusChange, videoElementRef],
  );
}
