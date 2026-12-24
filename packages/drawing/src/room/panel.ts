import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import type { NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import { LABEL_HEIGHT_IN_PIXELS, SKETCH_LABEL_GAP_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { computeProjectionMetrics, projectRadius } from "@ovr/drawing/overlay/project";
import { castRay, projectToCanvas, rotate } from "@ovr/drawing/room/cast";
import type { CanvasPoint, RoomPanel, RoomVector, RoomView } from "@ovr/drawing/room/geometry";

const NEAR_RADIUS = 0.12;

const MINIMUM_NEAR_COUNT = 3;

const SIDE_MARGIN_RATIO = 1.12;

const MINIMUM_LABELED_WIDTH_IN_PIXELS = 190;

const LABEL_BAND_IN_PIXELS = LABEL_HEIGHT_IN_PIXELS + 2 * SKETCH_LABEL_GAP_IN_PIXELS;

export type PanelRequest = {
  view: RoomView;
  videoSize: PixelSize;
  displaySize: PixelSize;
  at: NormalizedPoint;
  fallbackSpot: RoomVector | null;
  figures: readonly SketchFigure[];
};

export type PlannedPanel = {
  spot: RoomVector;
  widthInUnits: number;
  panel: RoomPanel;
};

export function toViewPoint(
  point: NormalizedPoint,
  videoSize: PixelSize,
  canvasSize: PixelSize,
): CanvasPoint {
  const { scale, offsetX, offsetY } = computeProjectionMetrics({
    canvasSize,
    videoSize,
    isMirrored: false,
  });
  const horizontal = (point.x / NORMALIZED_COORDINATE_MAXIMUM) * videoSize.width * scale;
  const vertical = (point.y / NORMALIZED_COORDINATE_MAXIMUM) * videoSize.height * scale;

  return {
    horizontal: (offsetX + horizontal) / canvasSize.width,
    vertical: (offsetY + vertical) / canvasSize.height,
  };
}

export function planPanels(request: PanelRequest): PlannedPanel[] {
  const depth = estimateDepth(request);

  return depth === null ? [] : request.figures.map((figure) => planPanel(figure, request, depth));
}

function planPanel(figure: SketchFigure, request: PanelRequest, depth: number): PlannedPanel {
  const { view, videoSize, displaySize } = request;
  const projection = { canvasSize: displaySize, videoSize, isMirrored: false };
  const sideInPixels = projectRadius(figure.size, projection);
  const band = figure.label === undefined ? 0 : LABEL_BAND_IN_PIXELS;
  const widthInPixels = Math.max(
    sideInPixels * SIDE_MARGIN_RATIO,
    band === 0 ? 0 : MINIMUM_LABELED_WIDTH_IN_PIXELS,
  );
  const heightInPixels = sideInPixels * SIDE_MARGIN_RATIO + band;
  const unitsPerPixel = (2 * depth) / ((view.projection[5] ?? 1) * displaySize.height);
  const { origin, direction } = castRay(
    view,
    toViewPoint(figure.center, videoSize, view.canvasSize),
  );
  const up = rotate(view.rotation, [0, 1, 0]);
  const drop = ((heightInPixels + band) / 2) * unitsPerPixel;
  const spot: RoomVector = [
    origin[0] + direction[0] * depth - up[0] * drop,
    origin[1] + direction[1] * depth - up[1] * drop,
    origin[2] + direction[2] * depth - up[2] * drop,
  ];

  return {
    spot,
    widthInUnits: widthInPixels * unitsPerPixel,
    panel: { figure, sideInPixels, widthInPixels, heightInPixels, toward: view.position },
  };
}

function estimateDepth(request: PanelRequest): number | null {
  const { view, videoSize, at, fallbackSpot } = request;
  const target = toViewPoint(at, videoSize, view.canvasSize);
  const near = view.points.filter((point) => isNear(view, point, target));

  if (near.length >= MINIMUM_NEAR_COUNT) {
    const depths = near.map((point) => readDepth(view, point)).toSorted((one, two) => one - two);

    return depths[Math.floor(depths.length / 2)] ?? null;
  }

  return fallbackSpot === null ? null : readDepth(view, fallbackSpot);
}

function isNear(view: RoomView, point: RoomVector, target: CanvasPoint): boolean {
  const projected = projectToCanvas(view, point);

  if (projected === null) {
    return false;
  }

  const heightRatio = view.canvasSize.height / view.canvasSize.width;
  const horizontal = projected.horizontal - target.horizontal;
  const vertical = (projected.vertical - target.vertical) * heightRatio;

  return Math.hypot(horizontal, vertical) < NEAR_RADIUS;
}

function readDepth(view: RoomView, point: RoomVector): number {
  const forward = rotate(view.rotation, [0, 0, -1]);

  return forward.reduce(
    (sum, part, axis) => sum + part * ((point[axis] ?? 0) - (view.position[axis] ?? 0)),
    0,
  );
}
