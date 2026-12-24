import { clusterColors, readColor } from "@ovr/vision/contour/cluster";
import { COLOR_VARIANCE_FLOOR, MINIMUM_LIKELIHOOD } from "@ovr/vision/contour/limits";
import type { ColorModel, PixelImage } from "@ovr/vision/contour/schema";

export function fitColorModels(image: PixelImage, pixels: readonly number[]): ColorModel[] {
  return clusterColors(image, pixels)
    .filter((cluster) => cluster.length > 0)
    .map((cluster) => fitColorModel(image, cluster, pixels.length));
}

export function measureCost(
  models: readonly ColorModel[],
  image: PixelImage,
  pixel: number,
): number {
  const [red, green, blue] = readColor(image, pixel);
  let likelihood = MINIMUM_LIKELIHOOD;

  for (const { weight, mean, inverse } of models) {
    const x = red - mean[0];
    const y = green - mean[1];
    const z = blue - mean[2];
    const distance =
      x * x * inverse[0] +
      y * y * inverse[3] +
      z * z * inverse[5] +
      2 * (x * y * inverse[1] + x * z * inverse[2] + y * z * inverse[4]);

    likelihood += weight * Math.exp(-distance / 2);
  }

  return -Math.log(likelihood);
}

function fitColorModel(image: PixelImage, cluster: readonly number[], total: number): ColorModel {
  const sums = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  for (const pixel of cluster) {
    const [r, g, b] = readColor(image, pixel);

    for (const [index, term] of [r, g, b, r * r, r * g, r * b, g * g, g * b, b * b].entries()) {
      sums[index] = (sums[index] ?? 0) + term;
    }
  }

  const [r = 0, g = 0, b = 0, rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0] = sums.map(
    (sum) => sum / cluster.length,
  );
  const covariance = [
    rr - r * r + COLOR_VARIANCE_FLOOR,
    rg - r * g,
    rb - r * b,
    gg - g * g + COLOR_VARIANCE_FLOOR,
    gb - g * b,
    bb - b * b + COLOR_VARIANCE_FLOOR,
  ] as const;

  return invertModel(cluster.length / total, [r, g, b], covariance);
}

function invertModel(
  share: number,
  mean: ColorModel["mean"],
  [a, b, c, d, e, f]: ColorModel["inverse"],
): ColorModel {
  const first = d * f - e * e;
  const second = c * e - b * f;
  const third = b * e - c * d;
  const determinant = a * first + b * second + c * third;

  return {
    weight: share / Math.sqrt(determinant),
    mean,
    inverse: [
      first / determinant,
      second / determinant,
      third / determinant,
      (a * f - c * c) / determinant,
      (b * c - a * e) / determinant,
      (a * d - b * b) / determinant,
    ],
  };
}
