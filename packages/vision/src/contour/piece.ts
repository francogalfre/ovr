import { findNeighbor } from "@ovr/vision/contour/neighbors";
import type { Mask, Position } from "@ovr/vision/contour/schema";

const SIDE_COUNT = 4;

export function keepPieceAt(mask: Mask, point: Position): Mask | null {
  const { width, height, pixels } = mask;
  const x = Math.min(width - 1, Math.max(0, Math.floor(point.x)));
  const y = Math.min(height - 1, Math.max(0, Math.floor(point.y)));
  const start = y * width + x;

  if (pixels[start] !== 1) {
    return null;
  }

  const piece = new Uint8Array(width * height);
  const stack = [start];

  piece[start] = 1;

  for (let pixel = stack.pop(); pixel !== undefined; pixel = stack.pop()) {
    for (let direction = 0; direction < SIDE_COUNT; direction += 1) {
      const neighbor = findNeighbor(width, height, pixel, direction);

      if (neighbor >= 0 && pixels[neighbor] === 1 && piece[neighbor] === 0) {
        piece[neighbor] = 1;
        stack.push(neighbor);
      }
    }
  }

  return { width, height, pixels: piece };
}
