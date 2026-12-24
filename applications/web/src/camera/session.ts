import type {
  CameraGestureRequest,
  CameraPreviewRequest,
  CameraStream,
  StartedCamera,
} from "@/camera/schema";
import { describeCameraFailure, startCameraStream, stopCameraStream } from "@/camera/stream";

export function startCameraInGesture<Stream extends CameraStream>(
  request: CameraGestureRequest<Stream>,
): Promise<StartedCamera<Stream>> {
  if (request.mediaDevices === undefined) {
    return Promise.resolve({ isReady: false, status: "insecure" });
  }

  return startCameraStream({
    mediaDevices: request.mediaDevices,
    choice: request.choice,
  }).then(
    (stream) => ({ isReady: true, stream }),
    (error: Error) => ({ isReady: false, status: describeCameraFailure(error) }),
  );
}

export function openCameraPreview<Stream extends CameraStream>(
  request: CameraPreviewRequest<Stream>,
): () => void {
  const { mediaDevices, choice, startedCamera } = request;
  let isPreviewOpen = true;
  let openStream: Stream | undefined;

  let starting: Promise<StartedCamera<Stream>>;
  if (startedCamera !== undefined && startedCamera !== null) {
    starting = startedCamera;
  } else if (mediaDevices !== undefined) {
    starting = startCameraInGesture({ mediaDevices, choice });
  } else {
    request.reportStatus("insecure");
    return () => {};
  }

  request.reportStatus("starting");

  starting.then((result) => {
    if (!isPreviewOpen) {
      if (result.isReady) {
        stopCameraStream(result.stream);
      }
      return;
    }

    if (!result.isReady) {
      request.reportStatus(result.status);
      return;
    }

    openStream = result.stream;
    request.showStream(result.stream);
    request.reportStatus("live");
  });

  return function closeCameraPreview(): void {
    isPreviewOpen = false;

    if (openStream !== undefined) {
      stopCameraStream(openStream);
    }
  };
}
