import { reverseDirection } from "@ovr/vision/contour/neighbors";
import {
  ROOT,
  SOURCE_TREE,
  hasRoom,
  pushEdge,
  readEdge,
  readTreeRoom,
} from "@ovr/vision/contour/residual";
import type { Bridge, FlowState } from "@ovr/vision/contour/schema";

export function augmentPath(state: FlowState, bridge: Bridge): void {
  const amount = Math.min(
    readEdge(state, bridge.source, bridge.direction),
    measureBranch(state, bridge.source),
    measureBranch(state, bridge.sink),
  );

  pushEdge(state, bridge.source, bridge.direction, amount);
  pushBranch(state, bridge.source, amount);
  pushBranch(state, bridge.sink, amount);
}

function measureBranch(state: FlowState, start: number): number {
  let pixel = start;
  let amount = Number.POSITIVE_INFINITY;

  while (state.parent[pixel] !== ROOT) {
    const parent = state.parent[pixel] ?? pixel;

    amount = Math.min(amount, readTreeRoom(state, parent, state.step[pixel] ?? 0));
    pixel = parent;
  }

  return Math.min(amount, Math.abs(state.terminal[pixel] ?? 0));
}

function pushBranch(state: FlowState, start: number, amount: number): void {
  const isSource = state.tree[start] === SOURCE_TREE;
  let pixel = start;

  while (state.parent[pixel] !== ROOT) {
    const parent = state.parent[pixel] ?? pixel;
    const direction = state.step[pixel] ?? 0;

    if (isSource) {
      pushEdge(state, parent, direction, amount);
    } else {
      pushEdge(state, pixel, reverseDirection(direction), amount);
    }

    if (!hasRoom(readTreeRoom(state, parent, direction))) {
      orphan(state, pixel);
    }

    pixel = parent;
  }

  drainTerminal(state, pixel, isSource ? amount : -amount);
}

function drainTerminal(state: FlowState, root: number, amount: number): void {
  state.terminal[root] = (state.terminal[root] ?? 0) - amount;

  if (!hasRoom(Math.abs(state.terminal[root] ?? 0))) {
    state.terminal[root] = 0;
    orphan(state, root);
  }
}

function orphan(state: FlowState, pixel: number): void {
  state.parent[pixel] = -1;
  state.orphans.push(pixel);
}
