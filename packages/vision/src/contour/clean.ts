import { CLOSING_RADIUS_IN_PIXELS, OPENING_RADIUS_IN_PIXELS } from "@ovr/vision/contour/limits";
import type { Mask, Position } from "@ovr/vision/contour/schema";

const AXES: readonly Position[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
];

const FILLED = 1;

const EMPTY = 0;

export function cleanMask(mask: Mask): Mask {
  const grown = spread(mask, CLOSING_RADIUS_IN_PIXELS, FILLED);
  const closed = spread(grown, CLOSING_RADIUS_IN_PIXELS, EMPTY);
  const shrunk = spread(closed, OPENING_RADIUS_IN_PIXELS, EMPTY);

  return spread(shrunk, OPENING_RADIUS_IN_PIXELS, FILLED);
}

function spread(mask: Mask, radius: number, filling: number): Mask {
  return AXES.reduce((spreading, axis) => spreadAlong(spreading, axis, radius, filling), mask);
}

function spreadAlong(mask: Mask, axis: Position, radius: number, filling: number): Mask {
  const { width, height, pixels } = mask;

  const spreadPixels = pixels.map((current, pixel) => {
    for (let step = -radius; step <= radius; step += 1) {
      const x = (pixel % width) + step * axis.x;
      const y = Math.floor(pixel / width) + step * axis.y;

      if (x >= 0 && y >= 0 && x < width && y < height && pixels[y * width + x] === filling) {
        return filling;
      }
    }

    return current;
  });

  return { width, height, pixels: spreadPixels };
}
