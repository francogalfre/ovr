import { encodeImage } from "@ovr/drawing/overlay/encode";
import { describeUnreadableFrame } from "@ovr/drawing/frame/light";
import type { CheckFrame, UnusableFrame } from "@ovr/drawing/frame/schema";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";

const CAMERA_OFF_REASON = "the camera is off or not ready";

const PICTURE_FAILED_REASON = "the picture could not be taken";

export async function takeFrame(
  dependencies: ObjectDependencies,
  widthInPixels: number,
): Promise<CheckFrame | UnusableFrame> {
  if (!dependencies.isCameraLive()) {
    return { reason: CAMERA_OFF_REASON };
  }

  try {
    return await readFrame(dependencies, widthInPixels);
  } catch (error) {
    const reason = error instanceof Error ? error.message : PICTURE_FAILED_REASON;

    dependencies.logger?.error("frame.capture.failed", { reason });

    return { reason: PICTURE_FAILED_REASON };
  }
}

async function readFrame(
  dependencies: ObjectDependencies,
  widthInPixels: number,
): Promise<CheckFrame | UnusableFrame> {
  const reference = dependencies.captureReference?.();

  if (!reference) {
    return { reason: CAMERA_OFF_REASON };
  }

  const unreadableReason = describeUnreadableFrame(reference);

  if (unreadableReason !== null) {
    return { reason: unreadableReason };
  }

  const picture = await dependencies.capture(widthInPixels);
  const { base64 } = await encodeImage(picture);

  return { image: base64, reference };
}
