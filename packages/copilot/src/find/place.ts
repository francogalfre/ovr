/*
 * A sighting is as old as its request. This finds where that spot is on the
 * frame the camera shows now, so a ring is never drawn where the object was.
 */
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelPoint } from "@ovr/contracts/overlay/schema";
import {
  normalizedPointFromVideoPoint,
  projectPoint,
  videoPointFromNormalizedPoint,
} from "@ovr/drawing/overlay/project";
import { locateAnywhere } from "@ovr/vision/tracking/locate";
import { findGrayPatchInFrame, isTrackingMatchConfident } from "@ovr/vision/tracking/match";
import type { PatchTemplate } from "@ovr/vision/tracking/schema";
import { buildTemplates } from "@ovr/vision/tracking/templates";
import { SHIFT_AGREEMENT_RADIUS_IN_PIXELS } from "@ovr/copilot/find/limits";
import { estimateShift } from "@ovr/copilot/find/motion";
import type { Placement, ScreenSide, SearchView } from "@ovr/copilot/find/schema";
import { isSameSpot } from "@ovr/copilot/find/spot";

const UNVERIFIED: Placement = { kind: "unverified" };

export function placeSighting(
  point: NormalizedPoint,
  sent: ReferenceFrame,
  current: ReferenceFrame,
  view: SearchView,
): Placement {
  const probe = { id: "probe", kind: "ring", style: "normal", target: "probe" } as const;
  const [template] = buildTemplates({ ...probe, center: point }, sent);
  const shift = estimateShift(sent, current);

  if (shift === null) {
    return placeLookalike(template, current, view);
  }

  const from = videoPointFromNormalizedPoint(point, current);
  const moved = placeOnScreen(normalizedPointFromVideoPoint(add(from, shift), current), view);

  if (moved.kind === "gone") {
    return moved;
  }

  if (template === undefined) {
    return isSameSpot(sent, current, from, shift) ? moved : UNVERIFIED;
  }

  return placeAgreeingMatch(template, shift, current, view);
}

function placeLookalike(
  template: PatchTemplate | undefined,
  current: ReferenceFrame,
  view: SearchView,
): Placement {
  const center =
    template === undefined ? null : locateAnywhere({ full: current, small: null }, template);

  return template === undefined || center === null
    ? UNVERIFIED
    : placeTemplate(template, center, current, view);
}

function placeAgreeingMatch(
  template: PatchTemplate,
  shift: PixelPoint,
  current: ReferenceFrame,
  view: SearchView,
): Placement {
  const expected = add(template.center, shift);
  const { center, confidence } = findGrayPatchInFrame(
    current,
    template.patch,
    expected,
    SHIFT_AGREEMENT_RADIUS_IN_PIXELS,
  );

  return isTrackingMatchConfident(confidence)
    ? placeTemplate(template, center, current, view)
    : UNVERIFIED;
}

function placeTemplate(
  template: PatchTemplate,
  center: PixelPoint,
  current: ReferenceFrame,
  view: SearchView,
): Placement {
  const point = normalizedPointFromVideoPoint(add(center, template.offset), current);

  return placeOnScreen(point, view);
}

function add(first: PixelPoint, second: PixelPoint): PixelPoint {
  return { x: first.x + second.x, y: first.y + second.y };
}

function findScreenSide(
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
