import { Vector3 } from "three";

import type { Direction, HandAction } from "@ovr/contracts/hands/schema";

const WAYS = {
  clockwise: [0, 0, 0],
  counterclockwise: [0, 0, 0],
  in: [0, 0, -1],
  out: [0, 0, 1],
  up: [0, 1, 0],
  down: [0, -1, 0],
  left: [-1, 0, 0],
  right: [1, 0, 0],
} satisfies Record<Direction, readonly [number, number, number]>;

export function readWay({ direction }: HandAction): Vector3 {
  return new Vector3(...WAYS[direction]);
}

export function readTurnSign({ direction }: HandAction): number {
  return direction === "clockwise" ? -1 : 1;
}
