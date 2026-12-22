import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import { COORDINATE_MAXIMUM, COORDINATE_MINIMUM } from "@ovr/contracts/point/limits";
import type { PathFigure } from "@ovr/contracts/overlay/figures";
import type { NormalizedBox, NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { SketchPlacement, SketchStroke } from "@ovr/contracts/sketch/schema";

import type { SketchPlacementRequest } from "@/tools/schema";

const CENTER_SIDE_RATIO = 0.6;

const EDGE_SIDE_RATIO = 0.38;

const PLACEMENT_CENTERS = {
  center: { x: 500, y: 500 },
  left: { x: 240, y: 500 },
  right: { x: 760, y: 500 },
  top: { x: 500, y: 240 },
  bottom: { x: 500, y: 700 },
} as const satisfies Record<SketchPlacement, NormalizedPoint>;

export function placeSketch(request: SketchPlacementRequest): PathFigure[] {
  const region = buildSketchRegion(request.placement, request.frameSize);

  return request.strokes.map((stroke) => buildStrokeFigure(stroke, region, request.isMirrored));
}

function buildSketchRegion(placement: SketchPlacement, frameSize: PixelSize): NormalizedBox {
  const sideRatio = placement === "center" ? CENTER_SIDE_RATIO : EDGE_SIDE_RATIO;
  const sideInPixels = sideRatio * Math.min(frameSize.width, frameSize.height);
  const width = (sideInPixels / frameSize.width) * NORMALIZED_COORDINATE_MAXIMUM;
  const height = (sideInPixels / frameSize.height) * NORMALIZED_COORDINATE_MAXIMUM;
  const center = PLACEMENT_CENTERS[placement];

  return { x: center.x - width / 2, y: center.y - height / 2, width, height };
}

function buildStrokeFigure(
  stroke: SketchStroke,
  region: NormalizedBox,
  isMirrored: boolean,
): PathFigure {
  const points = stroke.points.map((point) => placePoint(point, region));

  return {
    kind: "path",
    points: isMirrored ? points.map(mirrorPoint) : points,
    closed: stroke.isClosed,
    smooth: stroke.isSmooth,
    color: "signal",
    width: "medium",
  };
}

function placePoint([x, y]: [number, number], region: NormalizedBox): NormalizedPoint {
  return {
    x: region.x + clampRatio(x) * region.width,
    y: region.y + clampRatio(y) * region.height,
  };
}

function clampRatio(coordinate: number): number {
  const clamped = Math.min(Math.max(coordinate, COORDINATE_MINIMUM), COORDINATE_MAXIMUM);

  return clamped / COORDINATE_MAXIMUM;
}

function mirrorPoint(point: NormalizedPoint): NormalizedPoint {
  return { x: NORMALIZED_COORDINATE_MAXIMUM - point.x, y: point.y };
}
