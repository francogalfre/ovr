import { CLUSTER_ROUNDS, COMPONENT_COUNT } from "@/contour/limits";
import type { PixelImage } from "@/contour/schema";

type Color = readonly [number, number, number];

export function readColor({ data }: PixelImage, pixel: number): Color {
  return [data[pixel * 4] ?? 0, data[pixel * 4 + 1] ?? 0, data[pixel * 4 + 2] ?? 0];
}

export function clusterColors(image: PixelImage, pixels: readonly number[]): number[][] {
  const colors = pixels.map((pixel) => readColor(image, pixel));
  let centers = pickStartingCenters(colors);
  let clusters: number[] = [];

  for (let round = 0; round < CLUSTER_ROUNDS; round += 1) {
    clusters = colors.map((color) => findNearest(color, centers));
    centers = centers.map((center, index) => averageColor(colors, clusters, index) ?? center);
  }

  return centers.map((_center, index) =>
    pixels.filter((_pixel, position) => clusters[position] === index),
  );
}

function pickStartingCenters(colors: readonly Color[]): Color[] {
  const sorted = colors.toSorted(
    (first, second) => measureBrightness(first) - measureBrightness(second),
  );

  return Array.from({ length: COMPONENT_COUNT }, (_value, index) => {
    const position = Math.floor(((index + 0.5) / COMPONENT_COUNT) * sorted.length);

    return sorted[position] ?? [0, 0, 0];
  });
}

function measureBrightness([red, green, blue]: Color): number {
  return red * 3 + green * 6 + blue;
}

function findNearest([red, green, blue]: Color, centers: readonly Color[]): number {
  let nearest = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const [index, center] of centers.entries()) {
    const distance = (red - center[0]) ** 2 + (green - center[1]) ** 2 + (blue - center[2]) ** 2;

    if (distance < nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  }

  return nearest;
}

function averageColor(
  colors: readonly Color[],
  clusters: readonly number[],
  cluster: number,
): Color | null {
  const sum = [0, 0, 0, 0];

  for (const [position, color] of colors.entries()) {
    if (clusters[position] === cluster) {
      sum[0] = (sum[0] ?? 0) + color[0];
      sum[1] = (sum[1] ?? 0) + color[1];
      sum[2] = (sum[2] ?? 0) + color[2];
      sum[3] = (sum[3] ?? 0) + 1;
    }
  }

  const [red = 0, green = 0, blue = 0, count = 0] = sum;

  return count === 0 ? null : [red / count, green / count, blue / count];
}
