export const HORIZONTAL_STEPS = [1, -1, 0, 0, 1, -1, -1, 1] as const;

export const VERTICAL_STEPS = [0, 0, 1, -1, 1, -1, 1, -1] as const;

export const DIRECTION_COUNT = 8;

export function findNeighbor(
  width: number,
  height: number,
  pixel: number,
  direction: number,
): number {
  const x = (pixel % width) + (HORIZONTAL_STEPS[direction] ?? 0);
  const y = Math.floor(pixel / width) + (VERTICAL_STEPS[direction] ?? 0);

  return x < 0 || y < 0 || x >= width || y >= height ? -1 : y * width + x;
}

export function reverseDirection(direction: number): number {
  return direction ^ 1;
}
