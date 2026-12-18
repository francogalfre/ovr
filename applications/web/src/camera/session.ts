import type { CameraPreviewRequest, CameraStream } from "@/camera/schema";
import { describeCameraFailure, startCameraStream, stopCameraStream } from "@/camera/stream";

export function openCameraPreview<Stream extends CameraStream>(
  request: CameraPreviewRequest<Stream>,
): () => void {
  let isPreviewOpen = true;
  let openStream: Stream | undefined;

  request.reportStatus("starting");

  startCameraStream(request).then(
    (stream) => {
      if (!isPreviewOpen) {
        stopCameraStream(stream);
        return;
      }

      openStream = stream;
      request.showStream(stream);
      request.reportStatus("live");
    },
    (error: Error) => {
      request.reportStatus(describeCameraFailure(error));
    },
  );

  return function closeCameraPreview(): void {
    isPreviewOpen = false;

    if (openStream !== undefined) {
      stopCameraStream(openStream);
    }
  };
}
