import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

import {
  CHANGED_CELL_GRAY_DIFFERENCE,
  CHANGED_VIEW_CELL_SHARE,
  VIEW_GRID_COLUMNS,
  VIEW_GRID_ROWS,
} from "@/find/limits";

const SHARPNESS_SAMPLE_STRIDE = 3;

export function hasViewChanged(before: ReferenceFrame, after: ReferenceFrame): boolean {
  if (before.width !== after.width || before.height !== after.height) {
    return true;
  }

  const earlierCells = averageCells(before);
  const changedCount = averageCells(after).filter(
    (level, index) => Math.abs(level - (earlierCells[index] ?? 0)) > CHANGED_CELL_GRAY_DIFFERENCE,
  ).length;

  return changedCount / earlierCells.length >= CHANGED_VIEW_CELL_SHARE;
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

function averageCells({ pixels, width, height }: ReferenceFrame): number[] {
  const sums = Array.from({ length: VIEW_GRID_COLUMNS * VIEW_GRID_ROWS }, () => 0);
  const counts = sums.slice();

  for (const [index, pixel] of pixels.entries()) {
    const column = Math.floor(((index % width) * VIEW_GRID_COLUMNS) / width);
    const row = Math.floor((Math.floor(index / width) * VIEW_GRID_ROWS) / height);
    const cell = row * VIEW_GRID_COLUMNS + column;

    sums[cell] = (sums[cell] ?? 0) + pixel;
    counts[cell] = (counts[cell] ?? 0) + 1;
  }

  return sums.map((sum, cell) => sum / Math.max(1, counts[cell] ?? 0));
}
