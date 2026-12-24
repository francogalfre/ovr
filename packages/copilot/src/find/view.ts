import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import {
  CHANGED_CELL_GRAY_DIFFERENCE,
  CHANGED_VIEW_CELL_COUNT,
  VIEW_GRID_COLUMNS,
  VIEW_GRID_ROWS,
} from "@ovr/copilot/find/limits";

const SHARPNESS_SAMPLE_STRIDE = 3;

export function hasViewChanged(before: ReferenceFrame, after: ReferenceFrame): boolean {
  if (before.width !== after.width || before.height !== after.height) {
    return true;
  }

  const earlierCells = averageCells(before);
  const changedCount = averageCells(after).filter(
    (level, index) => Math.abs(level - (earlierCells[index] ?? 0)) > CHANGED_CELL_GRAY_DIFFERENCE,
  ).length;

  return changedCount >= CHANGED_VIEW_CELL_COUNT;
}

export function measureSharpness({ pixels, width, height }: ReferenceFrame): number {
  let stepSum = 0;
  let sampleCount = 0;

  for (let row = 0; row < height - 1; row += SHARPNESS_SAMPLE_STRIDE) {
    for (let column = 0; column < width - 1; column += SHARPNESS_SAMPLE_STRIDE) {
      const index = row * width + column;
      const pixel = pixels[index] ?? 0;

      stepSum +=
        Math.abs((pixels[index + 1] ?? 0) - pixel) + Math.abs((pixels[index + width] ?? 0) - pixel);
      sampleCount += 1;
    }
  }

  return sampleCount === 0 ? 0 : stepSum / sampleCount;
}

function averageCells({ pixels, width, height }: ReferenceFrame): Float64Array {
  const sums = new Float64Array(VIEW_GRID_COLUMNS * VIEW_GRID_ROWS);
  const counts = new Float64Array(sums.length);

  for (let row = 0; row < height; row += 1) {
    const firstCell = Math.floor((row * VIEW_GRID_ROWS) / height) * VIEW_GRID_COLUMNS;

    for (let column = 0; column < width; column += 1) {
      const cell = firstCell + Math.floor((column * VIEW_GRID_COLUMNS) / width);

      sums[cell] = (sums[cell] ?? 0) + (pixels[row * width + column] ?? 0);
      counts[cell] = (counts[cell] ?? 0) + 1;
    }
  }

  return sums.map((sum, cell) => sum / Math.max(1, counts[cell] ?? 0));
}
