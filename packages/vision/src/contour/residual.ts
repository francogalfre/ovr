import { MINIMUM_RESIDUAL_CAPACITY } from "@ovr/vision/contour/limits";
import { DIRECTION_COUNT, findNeighbor, reverseDirection } from "@ovr/vision/contour/neighbors";
import type { FlowState } from "@ovr/vision/contour/schema";

export const SOURCE_TREE = 1;

export const SINK_TREE = 2;

export const ROOT = -2;

export const NO_PARENT = -1;

export function readEdge(state: FlowState, from: number, direction: number): number {
  return state.capacity[from * DIRECTION_COUNT + direction] ?? 0;
}

export function pushEdge(state: FlowState, from: number, direction: number, amount: number): void {
  const to = findNeighbor(state.width, state.height, from, direction);
  const forward = from * DIRECTION_COUNT + direction;
  const backward = to * DIRECTION_COUNT + reverseDirection(direction);

  state.capacity[forward] = (state.capacity[forward] ?? 0) - amount;
  state.capacity[backward] = (state.capacity[backward] ?? 0) + amount;
}

export function hasRoom(amount: number): boolean {
  return amount > MINIMUM_RESIDUAL_CAPACITY;
}

export function readTreeRoom(state: FlowState, parent: number, direction: number): number {
  if (state.tree[parent] === SOURCE_TREE) {
    return readEdge(state, parent, direction);
  }

  const child = findNeighbor(state.width, state.height, parent, direction);

  return readEdge(state, child, reverseDirection(direction));
}
