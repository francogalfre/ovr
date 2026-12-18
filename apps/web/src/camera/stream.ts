import {
  IDEAL_FRAME_HEIGHT_IN_PIXELS,
  IDEAL_FRAME_WIDTH_IN_PIXELS,
  PERMISSION_DENIED_ERROR_NAME,
} from "@/camera/limits";
import type {
  CameraFacing,
  CameraStatus,
  CameraStream,
  CameraStreamRequest,
} from "@/camera/schema";

export function buildCameraConstraints(facing: CameraFacing): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      facingMode: facing,
      width: { ideal: IDEAL_FRAME_WIDTH_IN_PIXELS },
      height: { ideal: IDEAL_FRAME_HEIGHT_IN_PIXELS },
    },
  };
}

export function startCameraStream<Stream extends CameraStream>(
  request: CameraStreamRequest<Stream>,
): Promise<Stream> {
  const constraints = buildCameraConstraints(request.facing);

  return request.mediaDevices.getUserMedia(constraints);
}

export function stopCameraStream(stream: CameraStream): void {
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function describeCameraFailure(error: Error): CameraStatus {
  if (error.name === PERMISSION_DENIED_ERROR_NAME) {
    return "denied";
  }

  return "failed";
}
