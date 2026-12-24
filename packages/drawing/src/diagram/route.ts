// Picks the straightest curve between two boxes that crosses no other box.
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  findBorderPoint,
  findCenter,
  interpolate,
  isBoxInside,
  measureDistance,
} from "@ovr/drawing/diagram/border";
import { ARROW_HALF_WIDTH_IN_PIXELS, ARROW_LENGTH_IN_PIXELS } from "@ovr/drawing/diagram/limits";
import type { Curve, PlacedLink, Route, RouteRequest } from "@ovr/drawing/diagram/schema";

const STRAIGHT_BENDS = [0, 48, -48, 96, -96, 160, -160, 240, -240] as const;

const BACK_BENDS = [56, -56, 96, -96, 160, -160, 240, -240, 0] as const;

const SAMPLE_COUNT = 24;

const CLEARANCE_IN_PIXELS = 4;

export function sampleCurve(curve: Curve, ratio: number): PixelPoint {
  const first = interpolate(curve.start, curve.control, ratio);
  const second = interpolate(curve.control, curve.end, ratio);

  return interpolate(first, second, ratio);
}

function bendCurve(request: RouteRequest, bend: number): Curve {
  const first = findCenter(request.from);
  const second = findCenter(request.to);
  const length = Math.max(Math.hypot(second.x - first.x, second.y - first.y), 1);
  const middle = interpolate(first, second, 0.5);

  if (bend === 0) {
    const start = findBorderPoint(request.from, second);
    const end = findBorderPoint(request.to, first);

    return { start, control: interpolate(start, end, 0.5), end };
  }

  const control = {
    x: middle.x - ((second.y - first.y) / length) * bend,
    y: middle.y + ((second.x - first.x) / length) * bend,
  };

  return {
    start: findBorderPoint(request.from, control),
    control,
    end: findBorderPoint(request.to, control),
  };
}

function isCurveClear(curve: Curve, request: RouteRequest): boolean {
  const points = Array.from({ length: SAMPLE_COUNT + 1 }, (_, index) =>
    sampleCurve(curve, index / SAMPLE_COUNT),
  );
  const isLongEnough =
    measureDistance(curve.control, request.to) > ARROW_LENGTH_IN_PIXELS &&
    measureDistance(curve.control, request.from) > 0;

  return (
    isLongEnough &&
    points.every(
      (point) =>
        isBoxInside({ ...point, width: 0, height: 0 }, request.area) &&
        request.others.every((box) => measureDistance(point, box) > CLEARANCE_IN_PIXELS),
    )
  );
}

export function routeLink(request: RouteRequest): Route {
  const bends = request.link.isBack ? BACK_BENDS : STRAIGHT_BENDS;
  const curves = bends.map((bend) => bendCurve(request, bend));
  const clear = curves.find((curve) => isCurveClear(curve, request));

  return { curve: clear ?? bendCurve(request, 0), isClean: clear !== undefined };
}

export function buildArrowhead(curve: Curve): Omit<PlacedLink, "caption"> {
  const { start, control, end } = curve;
  const length = Math.max(Math.hypot(end.x - control.x, end.y - control.y), 1);
  const direction = { x: (end.x - control.x) / length, y: (end.y - control.y) / length };
  const base = {
    x: end.x - direction.x * ARROW_LENGTH_IN_PIXELS,
    y: end.y - direction.y * ARROW_LENGTH_IN_PIXELS,
  };
  const side = {
    x: -direction.y * ARROW_HALF_WIDTH_IN_PIXELS,
    y: direction.x * ARROW_HALF_WIDTH_IN_PIXELS,
  };
  const head = [
    end,
    { x: base.x + side.x, y: base.y + side.y },
    { x: base.x - side.x, y: base.y - side.y },
  ] as const;
  const isShort = length <= ARROW_LENGTH_IN_PIXELS;

  return {
    start,
    control: isShort ? interpolate(start, base, 0.5) : control,
    end,
    base,
    head,
  };
}
