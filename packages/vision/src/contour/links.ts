import { readColor } from "@ovr/vision/contour/cluster";
import { SMOOTHNESS_WEIGHT } from "@ovr/vision/contour/limits";
import { DIRECTION_COUNT, findNeighbor } from "@ovr/vision/contour/neighbors";
import type { PixelImage } from "@ovr/vision/contour/schema";

const STRAIGHT_DIRECTION_COUNT = 4;

export function buildLinks(image: PixelImage): Float32Array {
  const differences = measureDifferences(image);
  const sum = differences.reduce((total, difference) => total + Math.max(0, difference), 0);
  const count = differences.reduce((total, difference) => total + (difference < 0 ? 0 : 1), 0);
  const sharpness = sum === 0 ? 0 : count / (2 * sum);

  return differences.map((difference, index) => {
    const isStraight = index % DIRECTION_COUNT < STRAIGHT_DIRECTION_COUNT;
    const weight = SMOOTHNESS_WEIGHT * Math.exp(-sharpness * difference);

    return difference < 0 ? 0 : weight / (isStraight ? 1 : Math.SQRT2);
  });
}

function measureDifferences(image: PixelImage): Float32Array {
  const { width, height } = image;

  return new Float32Array(width * height * DIRECTION_COUNT).map((_value, index) => {
    const pixel = Math.floor(index / DIRECTION_COUNT);
    const neighbor = findNeighbor(width, height, pixel, index % DIRECTION_COUNT);

    if (neighbor < 0) {
      return -1;
    }

    const [red, green, blue] = readColor(image, pixel);
    const [otherRed, otherGreen, otherBlue] = readColor(image, neighbor);

    return (red - otherRed) ** 2 + (green - otherGreen) ** 2 + (blue - otherBlue) ** 2;
  });
}
