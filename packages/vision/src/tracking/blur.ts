import type { GrayPatch } from "@ovr/vision/tracking/schema";

function averageAlong(
  patch: GrayPatch,
  column: number,
  row: number,
  stepX: number,
  stepY: number,
  halfLength: number,
): number {
  let sum = 0;
  let count = 0;

  for (let tap = -halfLength; tap <= halfLength; tap += 1) {
    const x = Math.round(column + stepX * tap);
    const y = Math.round(row + stepY * tap);

    if (x >= 0 && y >= 0 && x < patch.width && y < patch.height) {
      sum += patch.pixels[y * patch.width + x] ?? 0;
      count += 1;
    }
  }

  return Math.round(sum / count);
}

export function blurPatch(
  patch: GrayPatch,
  angleInRadians: number,
  lengthInPixels: number,
): GrayPatch {
  if (lengthInPixels <= 1) {
    return patch;
  }

  const halfLength = Math.floor(lengthInPixels / 2);
  const stepX = Math.cos(angleInRadians);
  const stepY = Math.sin(angleInRadians);
  const pixels = new Uint8Array(patch.width * patch.height);

  for (let row = 0; row < patch.height; row += 1) {
    for (let column = 0; column < patch.width; column += 1) {
      pixels[row * patch.width + column] = averageAlong(
        patch,
        column,
        row,
        stepX,
        stepY,
        halfLength,
      );
    }
  }

  return { width: patch.width, height: patch.height, pixels };
}
