import type { PixelPoint } from "@ovr/contracts/overlay/schema";
import { TRACKING_COARSE_STRIDE_IN_PIXELS, TRACKING_MINIMUM_CONFIDENCE } from "@/tracking/limits";
import type { GrayFrame, GrayPatch, PatchMatch } from "@/tracking/schema";

function buildZeroMeanValues(patch: GrayPatch, stride: number): Float32Array {
  const sampledWidth = Math.ceil(patch.width / stride);
  const sampledHeight = Math.ceil(patch.height / stride);
  const values = new Float32Array(sampledWidth * sampledHeight);
  let pixelSum = 0;
  let outputIndex = 0;

  for (let row = 0; row < sampledHeight; row += 1) {
    const sourceRowStart = row * stride * patch.width;

    for (let column = 0; column < sampledWidth; column += 1) {
      const pixel = patch.pixels[sourceRowStart + column * stride] ?? 0;
      values[outputIndex] = pixel;
      pixelSum += pixel;
      outputIndex += 1;
    }
  }

  const mean = pixelSum / values.length;

  for (let index = 0; index < values.length; index += 1) {
    values[index] = (values[index] ?? 0) - mean;
  }

  return values;
}

function computeEnergy(values: Float32Array): number {
  let energy = 0;

  for (const value of values) {
    energy += value * value;
  }

  return energy;
}

function computeCrossCorrelation(
  frame: GrayFrame,
  templateValues: Float32Array,
  templateEnergy: number,
  patch: GrayPatch,
  left: number,
  top: number,
  stride: number,
): number {
  if (templateEnergy <= 0) {
    return 0;
  }

  const sampledWidth = Math.ceil(patch.width / stride);
  const sampledHeight = Math.ceil(patch.height / stride);
  const sampleCount = sampledWidth * sampledHeight;
  const sums = { imageSum: 0, imageSquaredSum: 0, dotProduct: 0 };

  for (let row = 0; row < sampledHeight; row += 1) {
    const frameRowStart = (top + row * stride) * frame.width + left;
    const templateRowStart = row * sampledWidth;

    for (let column = 0; column < sampledWidth; column += 1) {
      const imagePixel = frame.pixels[frameRowStart + column * stride] ?? 0;
      const templateValue = templateValues[templateRowStart + column] ?? 0;
      sums.imageSum += imagePixel;
      sums.imageSquaredSum += imagePixel * imagePixel;
      sums.dotProduct += templateValue * imagePixel;
    }
  }

  const imageVariance = sums.imageSquaredSum - (sums.imageSum * sums.imageSum) / sampleCount;

  if (imageVariance <= 0) {
    return 0;
  }

  return sums.dotProduct / Math.sqrt(templateEnergy * imageVariance);
}

function isPatchInsideFrame(
  frame: GrayFrame,
  patch: GrayPatch,
  left: number,
  top: number,
): boolean {
  return (
    left >= 0 && top >= 0 && left + patch.width <= frame.width && top + patch.height <= frame.height
  );
}

function clampConfidence(confidence: number): number {
  return Math.min(Math.max(confidence, -1), 1);
}

function scoreCandidate(
  frame: GrayFrame,
  patch: GrayPatch,
  templateValues: Float32Array,
  templateEnergy: number,
  center: PixelPoint,
  stride: number,
): number {
  const left = center.x - Math.floor(patch.width / 2);
  const top = center.y - Math.floor(patch.height / 2);

  if (!isPatchInsideFrame(frame, patch, left, top)) {
    return Number.NEGATIVE_INFINITY;
  }

  return computeCrossCorrelation(frame, templateValues, templateEnergy, patch, left, top, stride);
}

function findCoarseMatch(
  frame: GrayFrame,
  patch: GrayPatch,
  templateValues: Float32Array,
  templateEnergy: number,
  expectedCenter: PixelPoint,
  searchRadiusInPixels: number,
): PatchMatch {
  const expectedX = Math.round(expectedCenter.x);
  const expectedY = Math.round(expectedCenter.y);
  const stepCount = Math.floor(searchRadiusInPixels / TRACKING_COARSE_STRIDE_IN_PIXELS);
  const positionsPerSide = 2 * stepCount + 1;
  let bestCenter: PixelPoint = { x: expectedX, y: expectedY };
  let bestConfidence = Number.NEGATIVE_INFINITY;
  let hasCandidate = false;

  for (let index = 0; index < positionsPerSide * positionsPerSide; index += 1) {
    const offsetX = ((index % positionsPerSide) - stepCount) * TRACKING_COARSE_STRIDE_IN_PIXELS;
    const offsetY =
      (Math.floor(index / positionsPerSide) - stepCount) * TRACKING_COARSE_STRIDE_IN_PIXELS;
    const candidateCenter = { x: expectedX + offsetX, y: expectedY + offsetY };
    const confidence = scoreCandidate(
      frame,
      patch,
      templateValues,
      templateEnergy,
      candidateCenter,
      TRACKING_COARSE_STRIDE_IN_PIXELS,
    );

    if (confidence > bestConfidence) {
      bestConfidence = confidence;
      bestCenter = candidateCenter;
      hasCandidate = true;
    }
  }

  if (!hasCandidate) {
    return { center: expectedCenter, confidence: 0 };
  }

  return { center: bestCenter, confidence: bestConfidence };
}

function refineMatch(
  frame: GrayFrame,
  patch: GrayPatch,
  templateValues: Float32Array,
  templateEnergy: number,
  coarseMatch: PatchMatch,
): PatchMatch {
  let bestCenter = coarseMatch.center;
  let bestConfidence = Number.NEGATIVE_INFINITY;

  for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
    for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
      const candidateCenter = {
        x: coarseMatch.center.x + offsetX,
        y: coarseMatch.center.y + offsetY,
      };
      const confidence = scoreCandidate(
        frame,
        patch,
        templateValues,
        templateEnergy,
        candidateCenter,
        1,
      );

      if (confidence > bestConfidence) {
        bestConfidence = confidence;
        bestCenter = candidateCenter;
      }
    }
  }

  if (bestConfidence === Number.NEGATIVE_INFINITY) {
    return coarseMatch;
  }

  return { center: bestCenter, confidence: clampConfidence(bestConfidence) };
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
    const targetStart = row * patchSize;
    pixels.set(frame.pixels.subarray(sourceStart, sourceStart + patchSize), targetStart);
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
  const coarseValues = buildZeroMeanValues(patch, TRACKING_COARSE_STRIDE_IN_PIXELS);
  const coarseMatch = findCoarseMatch(
    frame,
    patch,
    coarseValues,
    computeEnergy(coarseValues),
    expectedCenter,
    searchRadiusInPixels,
  );
  const fullValues = buildZeroMeanValues(patch, 1);

  return refineMatch(frame, patch, fullValues, computeEnergy(fullValues), coarseMatch);
}
