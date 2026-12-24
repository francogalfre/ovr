// The faint white arrow and tap ring, painted flat over the hands from points in the thing's frame.
import { Vector3 } from "three";
import type { PerspectiveCamera } from "three";

import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import { drawHead, measureHeadLength } from "@ovr/drawing/overlay/kinds/head";
import { strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import type { DrawingPalette, HeadRequest } from "@ovr/drawing/overlay/schema";
import type { Actor } from "@ovr/drawing/hands/scene/schema";

const CUE_WIDTH_IN_PIXELS = 1.75;

const CUE_OPACITY = 0.85;

const TAIL_WIDTH_IN_PIXELS = 7;

const TIP_WIDTH_IN_PIXELS = 1.5;

const RING_START_IN_METERS = 0.008;

const RING_GROWTH_IN_METERS = 0.018;

const SCREEN_MARGIN_IN_PIXELS = 16;

export type CueRequest = {
  surface: CanvasRenderingContext2D;
  palette: DrawingPalette;
  camera: PerspectiveCamera;
  size: PixelSize;
  actor: Actor;
  opacity: number;
  tap: number | null;
};

export function paintCue(request: CueRequest): void {
  paintRing(request);
  paintArrow(request);
}

function paintArrow(request: CueRequest): void {
  const { surface, palette, actor } = request;
  const points = (actor.cue?.points ?? []).map((point) =>
    keepOnScreen(projectPoint(request, point), request.size),
  );
  const tip = points.at(-1);
  const before = points.at(-2);
  const [first] = points;

  if (tip === undefined || before === undefined || first === undefined) {
    return;
  }

  surface.globalAlpha = request.opacity * CUE_OPACITY;
  surface.beginPath();

  if (actor.cue?.isTapered === true) {
    traceTaper(surface, first, tip);
    surface.fillStyle = palette.white;
    surface.fill();
  } else {
    tracePath(surface, points);
    stroke(request);
  }

  const head = buildHead(before, tip);

  drawHead({ surface, palette, color: palette.white, progress: 1, head });
}

function paintRing(request: CueRequest): void {
  const { surface, tap } = request;

  if (tap === null) {
    return;
  }

  const center = projectPoint(request, new Vector3());
  const radius = RING_START_IN_METERS + RING_GROWTH_IN_METERS * tap;
  const edge = projectPoint(request, new Vector3(radius, 0, 0));

  surface.globalAlpha = request.opacity * (1 - tap);
  surface.beginPath();
  surface.arc(center.x, center.y, Math.hypot(edge.x - center.x, edge.y - center.y), 0, Math.PI * 2);
  stroke(request);
}

function stroke({ surface, palette }: CueRequest): void {
  strokePathWithOutline({
    surface,
    palette,
    color: palette.white,
    strokeWidthInPixels: CUE_WIDTH_IN_PIXELS,
    pathLengthInPixels: 0,
    progress: 1,
  });
}

function tracePath(surface: CanvasRenderingContext2D, points: readonly PixelPoint[]): void {
  for (const [index, point] of points.entries()) {
    if (index === 0) {
      surface.moveTo(point.x, point.y);
    } else {
      surface.lineTo(point.x, point.y);
    }
  }
}

function traceTaper(surface: CanvasRenderingContext2D, tail: PixelPoint, tip: PixelPoint): void {
  const length = Math.hypot(tip.x - tail.x, tip.y - tail.y) || 1;
  const across = { x: -(tip.y - tail.y) / length, y: (tip.x - tail.x) / length };
  const at = (point: PixelPoint, width: number): PixelPoint => ({
    x: point.x + (across.x * width) / 2,
    y: point.y + (across.y * width) / 2,
  });

  tracePath(surface, [
    at(tail, TAIL_WIDTH_IN_PIXELS),
    at(tip, TIP_WIDTH_IN_PIXELS),
    at(tip, -TIP_WIDTH_IN_PIXELS),
    at(tail, -TAIL_WIDTH_IN_PIXELS),
  ]);
  surface.closePath();
}

function keepOnScreen({ x, y }: PixelPoint, { width, height }: PixelSize): PixelPoint {
  return {
    x: Math.min(width - SCREEN_MARGIN_IN_PIXELS, Math.max(SCREEN_MARGIN_IN_PIXELS, x)),
    y: Math.min(height - SCREEN_MARGIN_IN_PIXELS, Math.max(SCREEN_MARGIN_IN_PIXELS, y)),
  };
}

function projectPoint({ actor, camera, size }: CueRequest, point: Vector3): PixelPoint {
  actor.anchor.updateMatrixWorld();

  const projected = point.clone().applyMatrix4(actor.anchor.matrixWorld).project(camera);

  return {
    x: ((projected.x + 1) / 2) * size.width,
    y: ((1 - projected.y) / 2) * size.height,
  };
}

function buildHead(before: PixelPoint, tip: PixelPoint): HeadRequest["head"] {
  const length = Math.hypot(tip.x - before.x, tip.y - before.y) || 1;
  const reach = measureHeadLength(length * 8) / length;
  const way = { x: (tip.x - before.x) * reach, y: (tip.y - before.y) * reach };
  const front = { x: tip.x + way.x * 0.6, y: tip.y + way.y * 0.6 };

  return { tip: front, base: { x: front.x - way.x, y: front.y - way.y } };
}
