import { encodeImage } from "@/overlay/encode";
import { describeUnreadableFrame } from "@/tools/light";
import type { CheckFrame, ToolDependencies, UnusableFrame } from "@/tools/schema";

const CAMERA_OFF_REASON = "the camera is off or not ready";

const PICTURE_FAILED_REASON = "the picture could not be taken";

export async function takeFrame(
  dependencies: ToolDependencies,
  widthInPixels: number,
): Promise<CheckFrame | UnusableFrame> {
  const reference = dependencies.isCameraLive() ? dependencies.captureReference?.() : null;

  if (!reference) {
    return { reason: CAMERA_OFF_REASON };
  }

  const unreadableReason = describeUnreadableFrame(reference);

  if (unreadableReason !== null) {
    return { reason: unreadableReason };
  }

  try {
    const picture = await dependencies.capture(widthInPixels);
    const { base64 } = await encodeImage(picture);

    return { image: base64, reference };
  } catch (error) {
    const reason = error instanceof Error ? error.message : PICTURE_FAILED_REASON;

    dependencies.logger?.error("frame.capture.failed", { reason });

    return { reason: PICTURE_FAILED_REASON };
  }
}
