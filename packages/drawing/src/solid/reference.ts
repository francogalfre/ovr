import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import { startDeadline } from "@ovr/drawing/solid/deadline";
import { REFERENCE_WAIT_IN_MILLISECONDS } from "@ovr/drawing/solid/limits";
import type { ReferencePicture } from "@ovr/drawing/solid/schema";
import { takeFrame } from "@ovr/drawing/frame/take";
import type { CheckFrame, UnusableFrame } from "@ovr/drawing/frame/schema";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";

const HIDDEN_PAGE_REASON = "the app is not on screen";

const TIMEOUT_REASON = "the picture took too long";

export async function captureReferencePicture(
  objects: readonly RequestedObject[],
  dependencies: ObjectDependencies,
): Promise<ReferencePicture> {
  if (!objects.some((requested) => requested.fromCamera)) {
    return { image: null, reason: null };
  }

  if (dependencies.isPageHidden()) {
    return describeMissingPicture(HIDDEN_PAGE_REASON);
  }

  const frame = await waitForFrame(dependencies);

  return "image" in frame
    ? { image: frame.image, reason: null }
    : describeMissingPicture(frame.reason);
}

async function waitForFrame(dependencies: ObjectDependencies): Promise<CheckFrame | UnusableFrame> {
  const deadline = startDeadline(REFERENCE_WAIT_IN_MILLISECONDS, dependencies.solidClock);

  try {
    return await deadline.limit(takeFrame(dependencies, OVERLAY_CAPTURE_WIDTH_IN_PIXELS), 0);
  } catch {
    dependencies.logger?.warn("object.reference.failed", { reason: TIMEOUT_REASON });

    return { reason: TIMEOUT_REASON };
  }
}

function describeMissingPicture(reason: string): ReferencePicture {
  return { image: null, reason: `built from the name only, because ${reason}` };
}
