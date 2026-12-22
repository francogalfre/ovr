/*
 * A sighting is as old as its request. This finds where that spot is on the
 * frame the camera shows now, so a ring is never drawn where the object was.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { estimateShift } from "@/find/motion";
import type { Placement, ScreenSide, SearchView } from "@/find/schema";
import { isSameSpot } from "@/find/spot";
import {
  normalizedPointFromVideoPoint,
  projectPoint,
  videoPointFromNormalizedPoint,
} from "@/overlay/project";
import { locateTemplate } from "@/tracking/locate";
import { buildTemplates } from "@/tracking/templates";

export function placeSighting(
  point: NormalizedPoint,
  sent: ReferenceFrame,
  current: ReferenceFrame,
  view: SearchView,
): Placement {
  const probe = { id: "probe", kind: "ring", style: "normal", target: "probe" } as const;
  const [template] = buildTemplates({ ...probe, center: point }, sent);
  const center =
    template === undefined ? null : locateTemplate({ full: current, small: null }, template);

  if (template !== undefined && center !== null) {
    const followed = { x: center.x + template.offset.x, y: center.y + template.offset.y };

    return placeOnScreen(normalizedPointFromVideoPoint(followed, current), view);
  }

  return placeByShift(point, sent, current, view, template === undefined);
}

export function findScreenSide(
  point: NormalizedPoint,
  { readViewport, isMirrored }: SearchView,
): ScreenSide | null {
  const { displaySize, videoSize } = readViewport();
  const { x, y } = projectPoint(point, { canvasSize: displaySize, videoSize, isMirrored });

  if (x < 0) {
    return "left";
  }

  if (x > displaySize.width) {
    return "right";
  }

  if (y < 0) {
    return "top";
  }

  return y > displaySize.height ? "bottom" : null;
}

function placeOnScreen(point: NormalizedPoint, view: SearchView): Placement {
  const side = findScreenSide(point, view);

  return side === null ? { kind: "visible", point } : { kind: "gone", side };
}

function placeByShift(
  point: NormalizedPoint,
  sent: ReferenceFrame,
  current: ReferenceFrame,
  view: SearchView,
  isPlain: boolean,
): Placement {
  const shift = estimateShift(sent, current);

  if (shift === null) {
    return { kind: "unverified" };
  }

  const from = videoPointFromNormalizedPoint(point, current);
  const moved = { x: from.x + shift.x, y: from.y + shift.y };
  const placement = placeOnScreen(normalizedPointFromVideoPoint(moved, current), view);

  if (placement.kind === "gone") {
    return placement;
  }

  return isPlain && isSameSpot(sent, current, from, shift) ? placement : { kind: "unverified" };
}
