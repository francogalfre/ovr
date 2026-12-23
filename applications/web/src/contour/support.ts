import { readColor } from "@/contour/cluster";
import {
  EDGE_REACHES_IN_PIXELS,
  MAXIMUM_WEAK_STRETCH_SHARE,
  MINIMUM_EDGE_CONTRAST,
} from "@/contour/limits";
import type { PixelImage, Position } from "@/contour/schema";

export function isDrawnOffEdges(image: PixelImage, ring: readonly Position[]): boolean {
  const weak = ring.flatMap((from, index) =>
    findWeakSamples(image, from, ring[(index + 1) % ring.length] ?? from),
  );

  return measureLongestStretch(weak) > weak.length * MAXIMUM_WEAK_STRETCH_SHARE;
}

function findWeakSamples(image: PixelImage, from: Position, to: Position): boolean[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const normal = { x: (from.y - to.y) / length, y: (to.x - from.x) / length };

  return Array.from({ length: Math.ceil(length) }, (_value, step) => {
    const sample = {
      x: from.x + ((to.x - from.x) * step) / length,
      y: from.y + ((to.y - from.y) * step) / length,
    };

    return EDGE_REACHES_IN_PIXELS.every(
      (reach) => measureContrast(image, sample, normal, reach) < MINIMUM_EDGE_CONTRAST,
    );
  });
}

function measureContrast(
  image: PixelImage,
  sample: Position,
  normal: Position,
  reach: number,
): number {
  const near = findPixel(image, sample.x + normal.x * reach, sample.y + normal.y * reach);
  const far = findPixel(image, sample.x - normal.x * reach, sample.y - normal.y * reach);

  if (near === null || far === null) {
    return Number.POSITIVE_INFINITY;
  }

  const [red, green, blue] = readColor(image, near);
  const [otherRed, otherGreen, otherBlue] = readColor(image, far);

  return Math.hypot(red - otherRed, green - otherGreen, blue - otherBlue);
}

function findPixel({ width, height }: PixelImage, x: number, y: number): number | null {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const isInside = column >= 0 && row >= 0 && column < width && row < height;

  return isInside ? row * width + column : null;
}

function measureLongestStretch(samples: readonly boolean[]): number {
  let stretch = 0;
  let longest = 0;

  for (const isWeak of [...samples, ...samples]) {
    stretch = isWeak ? stretch + 1 : 0;
    longest = Math.max(longest, stretch);
  }

  return Math.min(longest, samples.length);
}
