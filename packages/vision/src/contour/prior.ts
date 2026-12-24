import {
  MAXIMUM_MODEL_PROBABILITY,
  MINIMUM_MODEL_PROBABILITY,
  MODEL_PRIOR_WEIGHT,
} from "@ovr/vision/contour/limits";
import type { Probability } from "@ovr/vision/contour/schema";

export function weighModel(prior: Probability | null, pixel: number): number {
  if (prior === null) {
    return 0;
  }

  const probability = Math.min(
    MAXIMUM_MODEL_PROBABILITY,
    Math.max(MINIMUM_MODEL_PROBABILITY, prior.values[pixel] ?? 0),
  );

  return MODEL_PRIOR_WEIGHT * Math.log(probability / (1 - probability));
}

function readAt({ width, height, values }: Probability, x: number, y: number): number {
  const column = Math.min(width - 1, Math.max(0, x));
  const row = Math.min(height - 1, Math.max(0, y));
  const left = Math.floor(column);
  const top = Math.floor(row);
  const right = Math.min(width - 1, left + 1);
  const bottom = Math.min(height - 1, top + 1);
  const across = column - left;
  const down = row - top;
  const above =
    (values[top * width + left] ?? 0) * (1 - across) + (values[top * width + right] ?? 0) * across;
  const below =
    (values[bottom * width + left] ?? 0) * (1 - across) +
    (values[bottom * width + right] ?? 0) * across;

  return above * (1 - down) + below * down;
}

export function resizeProbability(
  probability: Probability,
  width: number,
  height: number,
): Probability {
  const values = new Float32Array(width * height).map((_value, pixel) =>
    readAt(
      probability,
      (((pixel % width) + 0.5) * probability.width) / width - 0.5,
      ((Math.floor(pixel / width) + 0.5) * probability.height) / height - 0.5,
    ),
  );

  return { width, height, values };
}
