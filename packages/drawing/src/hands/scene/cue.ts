// The faint white arrow, painted flat over the hands from points in the thing's frame.
import type { PerspectiveCamera } from "three";

import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import { drawHead, measureHeadLength } from "@ovr/drawing/overlay/kinds/head";
import { strokePathWithOutline } from "@ovr/drawing/overlay/paint";
import type { DrawingPalette, HeadRequest } from "@ovr/drawing/overlay/schema";
import type { Actor } from "@ovr/drawing/hands/scene/schema";

const CUE_WIDTH_IN_PIXELS = 1.75;

const CUE_OPACITY = 0.85;

export type CueRequest = {
  surface: CanvasRenderingContext2D;
  palette: DrawingPalette;
  camera: PerspectiveCamera;
  size: PixelSize;
  actor: Actor;
  opacity: number;
};

export function paintCue(request: CueRequest): void {
  const points = listScreenPoints(request);
  const tip = points.at(-1);
  const before = points.at(-2);
  const [first] = points;

  if (tip === undefined || before === undefined || first === undefined) {
    return;
  }

  const { surface, palette } = request;
  const color = palette.white;

  surface.globalAlpha = request.opacity * CUE_OPACITY;
  surface.beginPath();
  surface.moveTo(first.x, first.y);

  for (const point of points.slice(1)) {
    surface.lineTo(point.x, point.y);
  }

  strokePathWithOutline({
    surface,
    palette,
    color,
    strokeWidthInPixels: CUE_WIDTH_IN_PIXELS,
    pathLengthInPixels: 0,
    progress: 1,
  });
  drawHead({ surface, palette, color, progress: 1, head: buildHead(before, tip) });
}

function listScreenPoints({ actor, camera, size }: CueRequest): PixelPoint[] {
  actor.anchor.updateMatrixWorld();

  return (actor.cue ?? []).map((point) => {
    const projected = point.clone().applyMatrix4(actor.anchor.matrixWorld).project(camera);

    return {
      x: ((projected.x + 1) / 2) * size.width,
      y: ((1 - projected.y) / 2) * size.height,
    };
  });
}

function buildHead(before: PixelPoint, tip: PixelPoint): HeadRequest["head"] {
  const length = Math.hypot(tip.x - before.x, tip.y - before.y) || 1;
  const reach = measureHeadLength(length * 8) / length;
  const way = { x: (tip.x - before.x) * reach, y: (tip.y - before.y) * reach };
  const front = { x: tip.x + way.x * 0.6, y: tip.y + way.y * 0.6 };

  return { tip: front, base: { x: front.x - way.x, y: front.y - way.y } };
}
