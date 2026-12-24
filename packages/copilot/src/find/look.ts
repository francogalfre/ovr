import type { ReserveExtraRequest } from "@ovr/contracts/point/schema";
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import { encodeImage } from "@ovr/drawing/overlay/encode";
import type { LookAnswer, SearchPorts, SearchTarget } from "@ovr/copilot/find/schema";

export async function lookForTargets(
  targets: readonly SearchTarget[],
  frame: ReferenceFrame,
  { provider, apiKey, capture, findPoints }: SearchPorts,
  reserveExtraRequest: ReserveExtraRequest,
): Promise<LookAnswer> {
  try {
    const picture = await capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
    const { base64 } = await encodeImage(picture);
    const labels = targets.map((target) => target.label);
    const request = { provider, apiKey, image: base64, labels, reserveExtraRequest };
    const { found } = await findPoints(request);

    return { kind: "answer", found, frame };
  } catch (error) {
    return { kind: "failure", message: error instanceof Error ? error.message : "" };
  }
}
