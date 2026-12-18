import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { CAMERA_STATUS_MESSAGES } from "@/camera/messages";
import type { CameraStatus } from "@/camera/schema";
import { openCameraPreview } from "@/camera/session";
import { DrawingCanvas } from "@/overlay/canvas";
import { drawingStore } from "@/overlay/store";

export function CameraPreview(): ReactElement {
  const videoElement = useRef<HTMLVideoElement>(null);
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("starting");

  useEffect(function connectCameraToVideo() {
    return openCameraPreview({
      mediaDevices: navigator.mediaDevices,
      facing: "user",
      showStream: (stream: MediaStream) => {
        if (videoElement.current !== null) {
          videoElement.current.srcObject = stream;
        }
      },
      reportStatus: setCameraStatus,
    });
  }, []);

  return (
    <section className="absolute inset-0">
      <video
        ref={videoElement}
        autoPlay
        muted
        playsInline
        className="size-full -scale-x-100 object-cover"
      />

      <DrawingCanvas videoElement={videoElement} drawingStore={drawingStore} isMirrored />

      {cameraStatus !== "live" && (
        <p className="absolute inset-x-0 bottom-12 px-6 text-center text-gris">
          {CAMERA_STATUS_MESSAGES[cameraStatus]}
        </p>
      )}
    </section>
  );
}
