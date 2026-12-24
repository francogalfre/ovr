import { adoptOrphans } from "@ovr/vision/contour/adopt";
import { augmentPath } from "@ovr/vision/contour/augment";
import { DIRECTION_COUNT, findNeighbor, reverseDirection } from "@ovr/vision/contour/neighbors";
import {
  NO_PARENT,
  ROOT,
  SINK_TREE,
  SOURCE_TREE,
  hasRoom,
  readTreeRoom,
} from "@ovr/vision/contour/residual";
import type { Bridge, FlowState, Graph } from "@ovr/vision/contour/schema";

export function cutGraph(graph: Graph): Uint8Array {
  const state = plantTrees(graph);
  let head = 0;

  while (head < state.queue.length) {
    const pixel = state.queue[head] ?? 0;
    const bridge = state.tree[pixel] === 0 ? null : growTree(state, pixel);

    if (bridge === null) {
      head += 1;
      continue;
    }

    augmentPath(state, bridge);
    adoptOrphans(state);
  }

  return Uint8Array.from(state.tree, (tree) => (tree === SOURCE_TREE ? 1 : 0));
}

function plantTrees(graph: Graph): FlowState {
  const size = graph.width * graph.height;
  const state: FlowState = {
    ...graph,
    capacity: graph.capacity.slice(),
    terminal: graph.terminal.slice(),
    tree: new Int8Array(size),
    parent: new Int32Array(size).fill(NO_PARENT),
    step: new Int8Array(size),
    queue: [],
    orphans: [],
  };

  for (const [pixel, strength] of state.terminal.entries()) {
    if (strength !== 0) {
      state.tree[pixel] = strength > 0 ? SOURCE_TREE : SINK_TREE;
      state.parent[pixel] = ROOT;
      state.queue.push(pixel);
    }
  }

  return state;
}

function growTree(state: FlowState, pixel: number): Bridge | null {
  for (let direction = 0; direction < DIRECTION_COUNT; direction += 1) {
    const neighbor = findNeighbor(state.width, state.height, pixel, direction);

    if (neighbor < 0 || !hasRoom(readTreeRoom(state, pixel, direction))) {
      continue;
    }

    if (state.tree[neighbor] === 0) {
      claimPixel(state, neighbor, pixel, direction);
    } else if (state.tree[neighbor] !== state.tree[pixel]) {
      return state.tree[pixel] === SOURCE_TREE
        ? { source: pixel, sink: neighbor, direction }
        : { source: neighbor, sink: pixel, direction: reverseDirection(direction) };
    }
  }

  return null;
}

function claimPixel(state: FlowState, pixel: number, parent: number, direction: number): void {
  state.tree[pixel] = state.tree[parent] ?? 0;
  state.parent[pixel] = parent;
  state.step[pixel] = direction;
  state.queue.push(pixel);
}
