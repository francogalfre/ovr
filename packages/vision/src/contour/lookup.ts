import type { PointFound } from "@ovr/contracts/point/schema";
import type { OverlayPointLookup } from "@ovr/drawing/overlay/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

import type { OutlineCutter } from "@ovr/vision/contour/schema";

export function addDeviceOutlines(
  findPoints: OverlayPointLookup,
  cutOutlines: OutlineCutter,
): OverlayPointLookup {
  return async function findPointsWithOutlines(request) {
    const response = await findPoints(request);
    const wanted = new Set((request.outlineLabels ?? []).map(normalizeTarget));
    const boxed = response.found.flatMap(({ label, box, point }) =>
      box !== undefined && wanted.has(normalizeTarget(label)) ? [{ label, box, point }] : [],
    );

    if (boxed.length === 0) {
      return response;
    }

    const outlines = await cutOutlines(request.image, boxed);
    const byLabel = new Map(boxed.map(({ label }, index) => [label, outlines[index] ?? null]));

    return { found: response.found.map((found) => attachOutline(found, byLabel.get(found.label))) };
  };
}

function attachOutline(found: PointFound, outline: PointFound["outline"] | null): PointFound {
  return outline ? { ...found, outline } : found;
}
