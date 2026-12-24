import { describe, expect, test } from "bun:test";

import { doBoxesOverlap, isBoxInside, measureDistance } from "@ovr/drawing/diagram/border";
import { layerDiagram } from "@ovr/drawing/diagram/layers";
import { layoutDiagram } from "@ovr/drawing/diagram/layout";
import { ARROW_LENGTH_IN_PIXELS, MINIMUM_TEXT_SIZE_IN_PIXELS } from "@ovr/drawing/diagram/limits";
import { computeFreeArea } from "@ovr/drawing/screen/region";

import { DIAGRAMS, fakeMeasure } from "@ovr/drawing/tests/diagram/fixtures";

const SCREENS = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];

const CASES = SCREENS.flatMap((screen) =>
  Object.entries(DIAGRAMS).map(([name, diagram]) => ({ name, diagram, screen })),
);

describe("layoutDiagram", () => {
  for (const { name, diagram, screen } of CASES) {
    const area = computeFreeArea(screen);
    const layout = layoutDiagram(diagram, { area, measure: fakeMeasure });
    const boxes = layout.nodes.map((node) => node.box);

    test(`fits ${name} on ${screen.width} wide without overlaps`, () => {
      const overlapping = boxes.filter((box, index) =>
        boxes.slice(index + 1).some((other) => doBoxesOverlap(box, other)),
      );
      const captions = layout.links.flatMap((link) => link.caption?.box ?? []);
      const covering = captions.filter((caption) =>
        boxes.some((box) => doBoxesOverlap(caption, box)),
      );

      expect(boxes).toHaveLength(diagram.nodes.length);
      expect(overlapping).toEqual([]);
      expect(covering).toEqual([]);
      expect(boxes.every((box) => isBoxInside(box, area))).toBe(true);
      expect(captions.every((box) => isBoxInside(box, area))).toBe(true);
      expect(layout.style.labelSizeInPixels).toBeGreaterThanOrEqual(MINIMUM_TEXT_SIZE_IN_PIXELS);
    });

    test(`links ${name} on ${screen.width} wide from border to border`, () => {
      for (const [index, link] of layout.links.entries()) {
        const ids = diagram.links[index];
        const from = layout.nodes.find((node) => node.id === ids?.from);
        const to = layout.nodes.find((node) => node.id === ids?.to);
        const [tip] = link.head;

        expect(measureDistance(link.start, from?.box ?? area)).toBeCloseTo(0, 3);
        expect(measureDistance(tip, to?.box ?? area)).toBeCloseTo(0, 3);
        expect(Math.hypot(tip.x - link.base.x, tip.y - link.base.y)).toBeCloseTo(
          ARROW_LENGTH_IN_PIXELS,
          3,
        );
      }
    });
  }

  test("goes left to right on a wide screen and top to bottom on a narrow one", () => {
    const [wide, narrow] = SCREENS.map((screen) =>
      layoutDiagram(DIAGRAMS["a chain of three"], {
        area: computeFreeArea(screen),
        measure: fakeMeasure,
      }),
    );

    expect(wide?.nodes[0]?.box.y).toBeCloseTo(wide?.nodes[2]?.box.y ?? 0, 0);
    expect(narrow?.nodes[0]?.box.y).toBeLessThan(narrow?.nodes[2]?.box.y ?? 0);
  });
});

describe("layerDiagram", () => {
  test("ignores the back link of a cycle when layering", () => {
    const layering = layerDiagram(DIAGRAMS["a cycle"]);

    expect(layering.layers).toEqual([["n0"], ["n1"], ["n2"]]);
    expect(layering.links.map((link) => link.isBack)).toEqual([false, false, true]);
  });
});
