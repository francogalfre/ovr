import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import { encodeImage } from "@ovr/drawing/overlay/encode";

import type { LookAnswer, SearchPorts, SearchTarget } from "@/find/schema";

export async function lookForTargets(
  targets: readonly SearchTarget[],
  frame: ReferenceFrame,
  { provider, apiKey, capture, findPoints }: SearchPorts,
): Promise<LookAnswer> {
  try {
    const picture = await capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
    const { base64 } = await encodeImage(picture);
    const labels = targets.map((target) => target.label);
    const { found } = await findPoints({ provider, apiKey, image: base64, labels });

    return { kind: "answer", found, frame };
  } catch (error) {
    return { kind: "failure", message: error instanceof Error ? error.message : "" };
  }
}
