import type { CameraPreviewRequest, CameraStream } from "@/camera/schema";
import { describeCameraFailure, startCameraStream, stopCameraStream } from "@/camera/stream";

export function openCameraPreview<Stream extends CameraStream>(
  request: CameraPreviewRequest<Stream>,
): () => void {
  const { mediaDevices, choice } = request;
  let isPreviewOpen = true;
  let openStream: Stream | undefined;

  if (mediaDevices === undefined) {
    request.reportStatus("insecure");

    return () => {};
  }

  request.reportStatus("starting");

  startCameraStream({ mediaDevices, choice }).then(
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
      if (isPreviewOpen) {
        request.reportStatus(describeCameraFailure(error));
      }
    },
  );

  return function closeCameraPreview(): void {
    isPreviewOpen = false;

    if (openStream !== undefined) {
      stopCameraStream(openStream);
    }
  };
}
