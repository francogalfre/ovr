import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import {
  ARROW_TIP_GAP_IN_PIXELS,
  POINTING_ARROW_ANGLES_IN_DEGREES,
  POINTING_ARROW_MAXIMUM_LENGTH_IN_PIXELS,
  POINTING_ARROW_MINIMUM_LENGTH_IN_PIXELS,
  POINTING_ARROW_RANK_COST_IN_PIXELS,
  POINTING_ARROW_ROOMY_LENGTH_IN_PIXELS,
  POINTING_ARROW_SCREEN_MARGIN_IN_PIXELS,
} from "@ovr/drawing/overlay/limits";
import type {
  AimCandidate,
  AimRequest,
  ArrowAim,
  ArrowSegment,
  PixelBox,
} from "@ovr/drawing/overlay/schema";

const HALF_TURN_IN_DEGREES = 180;

const CROSSING_SAMPLE_COUNT = 16;

export function placeArrow(box: PixelBox, aim: ArrowAim): ArrowSegment {
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const reach = Math.min(box.width / 2 / Math.abs(aim.x), box.height / 2 / Math.abs(aim.y));
  const distance = reach + ARROW_TIP_GAP_IN_PIXELS;
  const tip = { x: center.x + aim.x * distance, y: center.y + aim.y * distance };

  return {
    from: { x: tip.x + aim.x * aim.length, y: tip.y + aim.y * aim.length },
    tip,
  };
}

function measureAxisRoom(start: number, direction: number, size: number): number {
  const near = POINTING_ARROW_SCREEN_MARGIN_IN_PIXELS;
  const far = size - POINTING_ARROW_SCREEN_MARGIN_IN_PIXELS;
  const edge = direction > 0 ? far : near;

  if (direction > 0 ? start < near : start > far) {
    return 0;
  }

  return Math.max((edge - start) / direction, 0);
}

function measureRoom(box: PixelBox, aim: ArrowAim, canvasSize: PixelSize): number {
  const { tip } = placeArrow(box, aim);

  return Math.min(
    measureAxisRoom(tip.x, aim.x, canvasSize.width),
    measureAxisRoom(tip.y, aim.y, canvasSize.height),
  );
}

function isInside(point: PixelPoint, box: PixelBox): boolean {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  );
}

function isCrossing({ from, tip }: ArrowSegment, avoided: PixelBox | null): boolean {
  return (
    avoided !== null &&
    Array.from({ length: CROSSING_SAMPLE_COUNT + 1 }, (_value, step) => {
      const share = step / CROSSING_SAMPLE_COUNT;

      return { x: tip.x + (from.x - tip.x) * share, y: tip.y + (from.y - tip.y) * share };
    }).some((point) => isInside(point, avoided))
  );
}

function rateCandidate(request: AimRequest, degrees: number, rank: number): AimCandidate {
  const radians = (degrees * Math.PI) / HALF_TURN_IN_DEGREES;
  const direction = { x: Math.cos(radians), y: Math.sin(radians), length: 0 };
  const room = measureRoom(request.box, direction, request.canvasSize);
  const aim = { ...direction, length: Math.min(room, POINTING_ARROW_MAXIMUM_LENGTH_IN_PIXELS) };
  const isClear =
    room >= POINTING_ARROW_MINIMUM_LENGTH_IN_PIXELS &&
    !isCrossing(placeArrow(request.box, aim), request.avoided);
  const score =
    Math.min(room, POINTING_ARROW_ROOMY_LENGTH_IN_PIXELS) -
    rank * POINTING_ARROW_RANK_COST_IN_PIXELS;

  return { aim, isClear, score };
}

function isStillClear(request: AimRequest, aim: ArrowAim): boolean {
  return (
    measureRoom(request.box, aim, request.canvasSize) >= aim.length &&
    !isCrossing(placeArrow(request.box, aim), request.avoided)
  );
}

export function chooseAim(request: AimRequest): ArrowAim | null {
  const { previous } = request;

  if (previous !== undefined && isStillClear(request, previous)) {
    return previous;
  }

  const candidates = POINTING_ARROW_ANGLES_IN_DEGREES.map((degrees, rank) =>
    rateCandidate(request, degrees, rank),
  );
  const clear = candidates.filter((candidate) => candidate.isClear);
  const [best] = (clear.length > 0 ? clear : candidates).toSorted(
    (first, second) => second.score - first.score,
  );

  return best === undefined || best.aim.length < POINTING_ARROW_MINIMUM_LENGTH_IN_PIXELS
    ? null
    : best.aim;
}
