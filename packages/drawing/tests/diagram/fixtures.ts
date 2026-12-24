import type { Diagram } from "@ovr/contracts/diagram/schema";

import type { TextMeasure } from "@ovr/drawing/diagram/schema";

export const fakeMeasure: TextMeasure = (text, font) =>
  text.length * Number(/(\d+)px/u.exec(font)?.[1]) * 0.55;

export function createDiagram(
  count: number,
  pairs: readonly (readonly [number, number])[],
): Diagram {
  return {
    title: "How it works",
    nodes: Array.from({ length: count }, (_, index) => ({
      id: `n${index}`,
      label: `Step number ${index + 1}`,
      detail: "Does something important",
    })),
    links: pairs.map(([from, to]) => ({ from: `n${from}`, to: `n${to}`, label: "then" })),
  };
}

function createChain(count: number): Diagram {
  return createDiagram(
    count,
    Array.from({ length: count - 1 }, (_, index) => [index, index + 1] as const),
  );
}

export const DIAGRAMS = {
  "a chain of three": createChain(3),
  "a chain of six": createChain(6),
  "a fork and join": createDiagram(4, [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
  ]),
  "a cycle": createDiagram(3, [
    [0, 1],
    [1, 2],
    [2, 0],
  ]),
  "eight boxes": createChain(8),
};
