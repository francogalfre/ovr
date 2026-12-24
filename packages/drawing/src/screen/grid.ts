import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import type { PixelBox } from "@ovr/drawing/overlay/schema";
import type { Grid, GridRequest } from "@ovr/drawing/screen/schema";

export function chooseGrid(count: number, area: PixelSize, labelBandInPixels: number): Grid {
  let best: Grid = { columns: 1, rows: count, cellSideInPixels: 0 };

  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns);
    const cellSideInPixels = Math.min(area.width / columns, area.height / rows - labelBandInPixels);

    if (cellSideInPixels >= best.cellSideInPixels) {
      best = { columns, rows, cellSideInPixels };
    }
  }

  return best;
}

export function spreadCenters(request: GridRequest, region: PixelBox): PixelPoint[] {
  const { count, grid, labelBandInPixels } = request;
  const cellWidth = region.width / grid.columns;
  const cellHeight = region.height / grid.rows;

  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / grid.columns);
    const columnsInRow = Math.min(grid.columns, count - row * grid.columns);
    const columnFromMiddle = (index % grid.columns) - (columnsInRow - 1) / 2;

    return {
      x: region.x + region.width / 2 + columnFromMiddle * cellWidth,
      y: region.y + (row + 0.5) * cellHeight - labelBandInPixels / 2,
    };
  });
}
