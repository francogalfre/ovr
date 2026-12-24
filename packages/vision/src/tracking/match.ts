import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import {
  TRACKING_COARSE_STRIDE_IN_PIXELS,
  TRACKING_MINIMUM_CONFIDENCE,
} from "@ovr/vision/tracking/limits";
import type { GrayFrame, GrayPatch, PatchMatch, PreparedPatch } from "@ovr/vision/tracking/schema";

function sampleZeroMeanValues(patch: GrayPatch, stride: number): Float32Array {
  const sampledWidth = Math.ceil(patch.width / stride);
  const sampledHeight = Math.ceil(patch.height / stride);
  const values = new Float32Array(sampledWidth * sampledHeight);
  let pixelSum = 0;

  for (let index = 0; index < values.length; index += 1) {
    const row = Math.floor(index / sampledWidth) * stride;
    const pixel = patch.pixels[row * patch.width + (index % sampledWidth) * stride] ?? 0;

    values[index] = pixel;
    pixelSum += pixel;
  }

  const mean = pixelSum / values.length;

  for (let index = 0; index < values.length; index += 1) {
    values[index] = (values[index] ?? 0) - mean;
  }

  return values;
}

export function preparePatch(patch: GrayPatch, stride: number): PreparedPatch {
  const values = sampleZeroMeanValues(patch, stride);
  let energy = 0;

  for (const value of values) {
    energy += value * value;
  }

  return { width: patch.width, height: patch.height, stride, values, energy };
}

function correlate(frame: GrayFrame, prepared: PreparedPatch, left: number, top: number): number {
  const { stride, values, energy } = prepared;
  const sampledWidth = Math.ceil(prepared.width / stride);
  const sampledHeight = Math.ceil(prepared.height / stride);
  let imageSum = 0;
  let imageSquaredSum = 0;
  let dotProduct = 0;

  for (let row = 0; row < sampledHeight; row += 1) {
    const frameRowStart = (top + row * stride) * frame.width + left;

    for (let column = 0; column < sampledWidth; column += 1) {
      const pixel = frame.pixels[frameRowStart + column * stride] ?? 0;

      imageSum += pixel;
      imageSquaredSum += pixel * pixel;
      dotProduct += (values[row * sampledWidth + column] ?? 0) * pixel;
    }
  }

  const imageVariance = imageSquaredSum - (imageSum * imageSum) / values.length;

  if (energy <= 0 || imageVariance <= 0) {
    return 0;
  }

  return Math.min(1, dotProduct / Math.sqrt(energy * imageVariance));
}

export function scorePatchAt(
  frame: GrayFrame,
  prepared: PreparedPatch,
  center: PixelPoint,
): number {
  const left = center.x - Math.floor(prepared.width / 2);
  const top = center.y - Math.floor(prepared.height / 2);
  const isInside =
    left >= 0 &&
    top >= 0 &&
    left + prepared.width <= frame.width &&
    top + prepared.height <= frame.height;

  return isInside ? correlate(frame, prepared, left, top) : Number.NEGATIVE_INFINITY;
}

function findBestAround(
  frame: GrayFrame,
  prepared: PreparedPatch,
  origin: PixelPoint,
  radiusInPixels: number,
): PatchMatch {
  const step = prepared.stride;
  const stepCount = Math.floor(radiusInPixels / step);
  let best: PatchMatch = { center: origin, confidence: Number.NEGATIVE_INFINITY };

  for (let row = -stepCount; row <= stepCount; row += 1) {
    for (let column = -stepCount; column <= stepCount; column += 1) {
      const center = { x: origin.x + column * step, y: origin.y + row * step };
      const confidence = scorePatchAt(frame, prepared, center);

      if (confidence > best.confidence) {
        best = { center, confidence };
      }
    }
  }

  return best;
}

export function extractGrayPatch(
  frame: GrayFrame,
  center: PixelPoint,
  patchSize: number,
): GrayPatch | null {
  const halfSize = Math.floor(patchSize / 2);
  const left = Math.round(center.x) - halfSize;
  const top = Math.round(center.y) - halfSize;

  if (left < 0 || top < 0 || left + patchSize > frame.width || top + patchSize > frame.height) {
    return null;
  }

  const pixels = new Uint8Array(patchSize * patchSize);

  for (let row = 0; row < patchSize; row += 1) {
    const sourceStart = (top + row) * frame.width + left;

    pixels.set(frame.pixels.subarray(sourceStart, sourceStart + patchSize), row * patchSize);
  }

  return { width: patchSize, height: patchSize, pixels };
}

export function isTrackingMatchConfident(confidence: number): boolean {
  return confidence >= TRACKING_MINIMUM_CONFIDENCE;
}

export function findGrayPatchInFrame(
  frame: GrayFrame,
  patch: GrayPatch,
  expectedCenter: PixelPoint,
  searchRadiusInPixels: number,
): PatchMatch {
  const origin = { x: Math.round(expectedCenter.x), y: Math.round(expectedCenter.y) };
  const coarse = findBestAround(
    frame,
    preparePatch(patch, TRACKING_COARSE_STRIDE_IN_PIXELS),
    origin,
    searchRadiusInPixels,
  );
  const fine = findBestAround(frame, preparePatch(patch, 1), coarse.center, 1);

  if (fine.confidence === Number.NEGATIVE_INFINITY) {
    return { center: expectedCenter, confidence: 0 };
  }

  return fine;
}
