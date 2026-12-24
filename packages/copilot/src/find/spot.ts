import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import { MAXIMUM_SPOT_GRAY_ERROR, SPOT_SIZE_IN_PIXELS } from "@ovr/copilot/find/limits";

export function isSameSpot(
  before: ReferenceFrame,
  after: ReferenceFrame,
  point: PixelPoint,
  shift: PixelPoint,
): boolean {
  const left = Math.round(point.x) - SPOT_SIZE_IN_PIXELS / 2;
  const top = Math.round(point.y) - SPOT_SIZE_IN_PIXELS / 2;
  let differenceSum = 0;
  let sampleCount = 0;

  for (let index = 0; index < SPOT_SIZE_IN_PIXELS ** 2; index += 1) {
    const column = left + (index % SPOT_SIZE_IN_PIXELS);
    const row = top + Math.floor(index / SPOT_SIZE_IN_PIXELS);
    const earlier = readPixel(before, column, row);
    const later = readPixel(after, column + shift.x, row + shift.y);

    if (earlier !== null && later !== null) {
      differenceSum += Math.abs(earlier - later);
      sampleCount += 1;
    }
  }

  return sampleCount > 0 && differenceSum / sampleCount <= MAXIMUM_SPOT_GRAY_ERROR;
}

function readPixel({ pixels, width }: ReferenceFrame, column: number, row: number): number | null {
  const isInside = column >= 0 && column < width;

  return isInside ? (pixels[row * width + column] ?? null) : null;
}
