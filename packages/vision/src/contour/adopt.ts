import { DIRECTION_COUNT, findNeighbor, reverseDirection } from "@ovr/vision/contour/neighbors";
import { NO_PARENT, ROOT, hasRoom, readTreeRoom } from "@ovr/vision/contour/residual";
import type { FlowState } from "@ovr/vision/contour/schema";

export function adoptOrphans(state: FlowState): void {
  let orphan = state.orphans.pop();

  while (orphan !== undefined) {
    if (!findParent(state, orphan)) {
      freePixel(state, orphan);
    }

    orphan = state.orphans.pop();
  }
}

function findParent(state: FlowState, orphan: number): boolean {
  for (let direction = 0; direction < DIRECTION_COUNT; direction += 1) {
    const candidate = findNeighbor(state.width, state.height, orphan, direction);
    const back = reverseDirection(direction);

    if (candidate < 0 || state.tree[candidate] !== state.tree[orphan]) {
      continue;
    }

    if (hasRoom(readTreeRoom(state, candidate, back)) && isRooted(state, candidate)) {
      state.parent[orphan] = candidate;
      state.step[orphan] = back;

      return true;
    }
  }

  return false;
}

function isRooted(state: FlowState, start: number): boolean {
  let pixel = start;

  while (state.parent[pixel] !== ROOT && state.parent[pixel] !== NO_PARENT) {
    pixel = state.parent[pixel] ?? NO_PARENT;
  }

  return state.parent[pixel] === ROOT;
}

function freePixel(state: FlowState, orphan: number): void {
  for (let direction = 0; direction < DIRECTION_COUNT; direction += 1) {
    const neighbor = findNeighbor(state.width, state.height, orphan, direction);

    if (neighbor < 0 || state.tree[neighbor] !== state.tree[orphan]) {
      continue;
    }

    if (hasRoom(readTreeRoom(state, neighbor, reverseDirection(direction)))) {
      state.queue.push(neighbor);
    }

    if (state.parent[neighbor] === orphan) {
      state.parent[neighbor] = NO_PARENT;
      state.orphans.push(neighbor);
    }
  }

  state.tree[orphan] = 0;
}
