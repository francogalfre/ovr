import { describe, expect, test } from "bun:test";

import { cutGraph } from "@ovr/vision/contour/flow";
import { DIRECTION_COUNT, findNeighbor, reverseDirection } from "@ovr/vision/contour/neighbors";
import type { Graph } from "@ovr/vision/contour/schema";

const WIDTH = 3;

const HEIGHT = 3;

const SIZE = WIDTH * HEIGHT;

const GRAPH_COUNT = 40;

function buildGraph(seed: number): Graph {
  let state = seed + 1;
  const random = (limit: number): number => {
    state = (state * 48_271) % 2_147_483_647;

    return state % limit;
  };
  const terminal = Float32Array.from({ length: SIZE }, () => random(21) - 10);
  const capacity = new Float32Array(SIZE * DIRECTION_COUNT);

  for (let pixel = 0; pixel < SIZE; pixel += 1) {
    for (let direction = 0; direction < DIRECTION_COUNT; direction += 2) {
      const neighbor = findNeighbor(WIDTH, HEIGHT, pixel, direction);

      if (neighbor >= 0) {
        const weight = random(6);

        capacity[pixel * DIRECTION_COUNT + direction] = weight;
        capacity[neighbor * DIRECTION_COUNT + reverseDirection(direction)] = weight;
      }
    }
  }

  return { width: WIDTH, height: HEIGHT, capacity, terminal };
}

function measureEnergy({ capacity, terminal }: Graph, labels: ArrayLike<number>): number {
  return Array.from({ length: SIZE }, (_value, pixel) => {
    const strength = terminal[pixel] ?? 0;
    const isSource = labels[pixel] === 1;
    let energy = Math.max(0, isSource ? -strength : strength);

    for (let direction = 0; direction < DIRECTION_COUNT; direction += 1) {
      const neighbor = findNeighbor(WIDTH, HEIGHT, pixel, direction);

      if (isSource && neighbor >= 0 && labels[neighbor] !== 1) {
        energy += capacity[pixel * DIRECTION_COUNT + direction] ?? 0;
      }
    }

    return energy;
  }).reduce((sum, energy) => sum + energy, 0);
}

function findLowestEnergy(graph: Graph): number {
  const energies = Array.from({ length: 2 ** SIZE }, (_value, bits) =>
    measureEnergy(
      graph,
      Array.from({ length: SIZE }, (_label, pixel) => (bits >> pixel) & 1),
    ),
  );

  return Math.min(...energies);
}

describe("cutGraph", () => {
  test("finds the cheapest split of small random graphs", () => {
    const graphs = Array.from({ length: GRAPH_COUNT }, (_value, seed) => buildGraph(seed));
    const found = graphs.map((graph) => measureEnergy(graph, cutGraph(graph)));

    expect(found).toEqual(graphs.map(findLowestEnergy));
  });
});
