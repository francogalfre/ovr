import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import { LABEL_HEIGHT_IN_PIXELS, SKETCH_LABEL_GAP_IN_PIXELS } from "@ovr/drawing/overlay/limits";
import { projectPoint, unprojectPoint, unprojectRadius } from "@ovr/drawing/overlay/project";
import type { PixelBox, ProjectionRequest } from "@ovr/drawing/overlay/schema";
import { chooseGrid, spreadCenters } from "@ovr/drawing/screen/grid";
import { centerRegionAt, computeFreeArea, selectPlacementRegion } from "@ovr/drawing/screen/region";
import type { Grid, SketchLayout, SketchPlacementRequest } from "@ovr/drawing/screen/schema";

const LABEL_BAND_IN_PIXELS = LABEL_HEIGHT_IN_PIXELS + 2 * SKETCH_LABEL_GAP_IN_PIXELS;

const CELL_FILL_RATIOS = { small: 0.55, medium: 0.8, large: 0.95 } as const;

const SCREEN_SIDE_RATIOS = { small: 0.3, medium: 0.6, large: 0.9 } as const;

const SPOT_SIDE_RATIO = 0.5;

const SPOT_SPACING_RATIO = 1.15;

export function placeSketches(request: SketchPlacementRequest): SketchFigure[] {
  const projection = {
    videoSize: request.videoSize,
    canvasSize: request.displaySize,
    isMirrored: request.isMirrored,
  };
  const layout = arrangeSketches(request, projection);

  return request.pictures.flatMap((picture, index) => {
    const center = layout.centers[index];

    if (center === undefined) {
      return [];
    }

    const figure: SketchFigure = {
      kind: "sketch",
      center: unprojectPoint(center, projection),
      size: unprojectRadius(layout.sideInPixels, projection),
      strokes: picture.strokes,
    };

    if (picture.label !== undefined) {
      figure.label = picture.label;
    }

    return [figure];
  });
}

function arrangeSketches(
  request: SketchPlacementRequest,
  projection: ProjectionRequest,
): SketchLayout {
  const area = computeFreeArea(request.displaySize);
  const region = request.at === null ? selectPlacementRegion(request.placement, area) : area;
  const count = request.pictures.length;
  const grid = chooseGrid(count, region, LABEL_BAND_IN_PIXELS);
  const sideInPixels = selectSide(request, grid);
  const target =
    request.at === null
      ? region
      : centerAtSpot(projectPoint(request.at, projection), grid, sideInPixels, area);
  const centers = spreadCenters({ count, grid, labelBandInPixels: LABEL_BAND_IN_PIXELS }, target);

  return { sideInPixels, centers };
}

function selectSide(request: SketchPlacementRequest, grid: Grid): number {
  const shorterSide = Math.min(request.displaySize.width, request.displaySize.height);
  const spotRatio = request.at === null ? 1 : SPOT_SIDE_RATIO;
  const largestSide = shorterSide * SCREEN_SIDE_RATIOS[request.size] * spotRatio;
  const side = Math.min(grid.cellSideInPixels * CELL_FILL_RATIOS[request.size], largestSide);

  return Math.max(side, 1);
}

function centerAtSpot(
  spot: PixelPoint,
  grid: Grid,
  sideInPixels: number,
  area: PixelBox,
): PixelBox {
  const cellSide = sideInPixels * SPOT_SPACING_RATIO;
  const size = {
    width: grid.columns * cellSide,
    height: grid.rows * (cellSide + LABEL_BAND_IN_PIXELS),
  };

  return centerRegionAt(spot, size, area);
}
