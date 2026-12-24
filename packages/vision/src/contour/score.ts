/*
  How well a ring fits a frame: the share of its length that has a color edge across it,
  and, when the model answered, how much the ring and the model cover the same pixels.
*/
import { readColor } from "@ovr/vision/contour/cluster";
import { EDGE_REACHES_IN_PIXELS, MINIMUM_EDGE_CONTRAST } from "@ovr/vision/contour/limits";
import type { PixelImage, Position, Probability } from "@ovr/vision/contour/schema";
import { buildTrimap, CERTAIN_INSIDE } from "@ovr/vision/contour/trimap";

export function scoreRing(
  image: PixelImage,
  ring: readonly Position[],
  prior: Probability | null,
): number {
  const edges = measureEdgeShare(image, ring);

  if (prior === null) {
    return edges;
  }

  return (edges + measureAgreement(ring, prior)) / 2;
}

function measureEdgeShare(image: PixelImage, ring: readonly Position[]): number {
  const samples = ring.flatMap((from, index) =>
    findEdgeSamples(image, from, ring[(index + 1) % ring.length] ?? from),
  );

  return samples.filter(Boolean).length / Math.max(1, samples.length);
}

function findEdgeSamples(image: PixelImage, from: Position, to: Position): boolean[] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const normal = { x: (from.y - to.y) / length, y: (to.x - from.x) / length };

  return Array.from({ length: Math.ceil(length) }, (_value, step) => {
    const sample = {
      x: from.x + ((to.x - from.x) * step) / length,
      y: from.y + ((to.y - from.y) * step) / length,
    };

    return EDGE_REACHES_IN_PIXELS.some(
      (reach) => measureContrast(image, sample, normal, reach) >= MINIMUM_EDGE_CONTRAST,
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
    return 0;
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

function measureAgreement(
  ring: readonly Position[],
  { width, height, values }: Probability,
): number {
  const covered = buildTrimap(ring, width, height, 0);
  let both = 0;
  let either = 0;

  for (let pixel = 0; pixel < values.length; pixel += 1) {
    const isInRing = covered[pixel] === CERTAIN_INSIDE;
    const isInModel = (values[pixel] ?? 0) > 0.5;

    both += isInRing && isInModel ? 1 : 0;
    either += isInRing || isInModel ? 1 : 0;
  }

  return either === 0 ? 0 : both / either;
}
