import type { ConnectionAttempt, SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import { buildAppendEvents } from "@ovr/openai/events/append";
import { attachCameraTrack } from "@ovr/openai/peer/camera";

const CAMERA_ON_INSTRUCTION =
  "The camera is on. Use new frames to describe the current view. Don't announce this change.";

const CAMERA_OFF_INSTRUCTION =
  "The camera is off. Treat earlier images as history. If asked what is visible now, say you have no live view. Don't announce this change.";

export function changeCamera(runtime: SessionRuntime, track: MediaStreamTrack | null): void {
  if (runtime.isClosed || runtime.isClosing) {
    track?.stop();
    return;
  }

  runtime.camera = track;

  if (runtime.attempt !== null) {
    void syncCamera(runtime, runtime.attempt);
  }
}

export async function syncCamera(
  runtime: SessionRuntime,
  attempt: ConnectionAttempt,
): Promise<void> {
  await attachCameraTrack({
    sender: attempt.link.cameraSender,
    track: runtime.camera,
    logger: runtime.logger,
  });

  if (runtime.attempt === attempt) {
    announceCamera(runtime, attempt);
  }
}

function announceCamera(runtime: SessionRuntime, attempt: ConnectionAttempt): void {
  const hasCamera = runtime.camera !== null;

  if (!attempt.isStarted || hasCamera === attempt.hasAnnouncedCamera) {
    return;
  }

  attempt.hasAnnouncedCamera = hasCamera;
  const instruction = hasCamera ? CAMERA_ON_INSTRUCTION : CAMERA_OFF_INSTRUCTION;

  for (const event of buildAppendEvents("session.instructions.append", instruction)) {
    sendSessionEvent(runtime, event);
  }
}
