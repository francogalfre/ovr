import type { Mask, Position } from "@ovr/vision/contour/schema";

const HEADINGS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
] as const;

const AHEAD_PIXELS = [
  { right: { x: 0, y: 0 }, left: { x: 0, y: -1 } },
  { right: { x: -1, y: 0 }, left: { x: 0, y: 0 } },
  { right: { x: -1, y: -1 }, left: { x: -1, y: 0 } },
  { right: { x: 0, y: -1 }, left: { x: -1, y: -1 } },
] as const;

export function traceBoundary(mask: Mask): Position[] {
  const first = mask.pixels.indexOf(1);

  if (first < 0) {
    return [];
  }

  const start = { x: first % mask.width, y: Math.floor(first / mask.width) };
  const corners: Position[] = [];
  let corner = start;
  let heading = 0;

  do {
    const turn = chooseHeading(mask, corner, heading);

    if (turn !== heading) {
      corners.push(corner);
    }

    heading = turn;
    corner = {
      x: corner.x + (HEADINGS[heading]?.x ?? 0),
      y: corner.y + (HEADINGS[heading]?.y ?? 0),
    };
  } while (corner.x !== start.x || corner.y !== start.y);

  return corners[0]?.x === start.x && corners[0].y === start.y ? corners : [start, ...corners];
}

function chooseHeading(mask: Mask, corner: Position, heading: number): number {
  const ahead = AHEAD_PIXELS[heading];

  if (ahead === undefined || !isFilled(mask, corner, ahead.right)) {
    return (heading + 1) % HEADINGS.length;
  }

  return isFilled(mask, corner, ahead.left) ? (heading + 3) % HEADINGS.length : heading;
}

function isFilled({ width, height, pixels }: Mask, corner: Position, offset: Position): boolean {
  const x = corner.x + offset.x;
  const y = corner.y + offset.y;

  return x >= 0 && y >= 0 && x < width && y < height && pixels[y * width + x] === 1;
}
