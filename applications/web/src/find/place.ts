/*
 * A sighting is as old as its request. This finds where that spot is on the
 * frame the camera shows now, so a ring is never drawn where the object was.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

import { estimateShift } from "@/find/motion";
import type { Placement, ScreenSide } from "@/find/schema";
import { hasViewChanged } from "@/find/view";
import {
  normalizedPointFromVideoPoint,
  projectPoint,
  videoPointFromNormalizedPoint,
} from "@/overlay/project";
import type { ProblemView } from "@/tools/schema";
import { locateTemplate } from "@/tracking/locate";
import { buildTemplates } from "@/tracking/templates";

export function placeSighting(
  point: NormalizedPoint,
  sent: ReferenceFrame,
  current: ReferenceFrame,
  view: ProblemView,
): Placement {
  const probe = { id: "probe", kind: "ring", style: "normal", target: "probe" } as const;
  const [template] = buildTemplates({ ...probe, center: point }, sent);

  if (template === undefined) {
    return hasViewChanged(sent, current)
      ? placeByMotion(point, sent, current, view)
      : placeOnScreen(point, view);
  }

  const center = locateTemplate({ full: current, small: null }, template);

  if (center === null) {
    const moved = placeByMotion(point, sent, current, view);

    return moved.kind === "gone" ? moved : { kind: "unverified" };
  }

  const followed = { x: center.x + template.offset.x, y: center.y + template.offset.y };

  return placeOnScreen(normalizedPointFromVideoPoint(followed, current), view);
}

export function findScreenSide(
  point: NormalizedPoint,
  { readViewport, isMirrored }: ProblemView,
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

function placeOnScreen(point: NormalizedPoint, view: ProblemView): Placement {
  const side = findScreenSide(point, view);

  return side === null ? { kind: "visible", point } : { kind: "gone", side };
}

function placeByMotion(
  point: NormalizedPoint,
  sent: ReferenceFrame,
  current: ReferenceFrame,
  view: ProblemView,
): Placement {
  const shift = estimateShift(sent, current);

  if (shift === null) {
    return { kind: "unverified" };
  }

  const from = videoPointFromNormalizedPoint(point, current);
  const moved = { x: from.x + shift.x, y: from.y + shift.y };
  const side = findScreenSide(normalizedPointFromVideoPoint(moved, current), view);

  return side === null ? { kind: "unverified" } : { kind: "gone", side };
}
