import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { RequestedObject } from "@ovr/contracts/object/schema";

import type { ReferencePicture } from "@/solid/schema";
import { takeFrame } from "@/tools/frame";
import type { ToolDependencies } from "@/tools/schema";

const HIDDEN_PAGE_REASON = "the app is not on screen";

export async function captureReferencePicture(
  objects: readonly RequestedObject[],
  dependencies: ToolDependencies,
): Promise<ReferencePicture> {
  if (!objects.some((object) => object.fromCamera)) {
    return { image: null, reason: null };
  }

  if (dependencies.isPageHidden()) {
    return describeMissingPicture(HIDDEN_PAGE_REASON);
  }

  const frame = await takeFrame(dependencies, OVERLAY_CAPTURE_WIDTH_IN_PIXELS);

  return "image" in frame
    ? { image: frame.image, reason: null }
    : describeMissingPicture(frame.reason);
}

function describeMissingPicture(reason: string): ReferencePicture {
  return { image: null, reason: `built from the name only, because ${reason}` };
}
