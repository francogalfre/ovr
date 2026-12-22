import {
  DEVICE_MISSING_ERROR_NAME,
  IDEAL_FRAME_HEIGHT_IN_PIXELS,
  IDEAL_FRAME_WIDTH_IN_PIXELS,
  PERMISSION_DENIED_ERROR_NAME,
} from "@/camera/limits";
import type {
  CameraChoice,
  CameraStatus,
  CameraStream,
  CameraStreamRequest,
} from "@/camera/schema";

export function buildCameraConstraints(choice: CameraChoice): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      ...selectCameraSource(choice),
      width: { ideal: IDEAL_FRAME_WIDTH_IN_PIXELS },
      height: { ideal: IDEAL_FRAME_HEIGHT_IN_PIXELS },
    },
  };
}

function selectCameraSource(choice: CameraChoice): MediaTrackConstraints {
  if (choice.deviceId !== null) {
    return { deviceId: { exact: choice.deviceId } };
  }

  return { facingMode: choice.isExact ? { exact: choice.facing } : choice.facing };
}

export function startCameraStream<Stream extends CameraStream>(
  request: CameraStreamRequest<Stream>,
): Promise<Stream> {
  const constraints = buildCameraConstraints(request.choice);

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

  if (error.name === DEVICE_MISSING_ERROR_NAME) {
    return "missing";
  }

  return "failed";
}
