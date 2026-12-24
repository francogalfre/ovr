import { describe, expect, test } from "bun:test";

import type { Coordinates, PointResponse } from "@ovr/contracts/point/schema";
import { buildDrawingBatch } from "@ovr/drawing/overlay/batch";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

import { addDeviceOutlines } from "@ovr/vision/contour/lookup";
import type { OutlineTarget } from "@ovr/vision/contour/schema";

const OUTLINE: Coordinates[] = [
  [100, 100],
  [100, 500],
  [500, 500],
];

const RESPONSE: PointResponse = {
  found: [
    { label: "mug", point: [300, 300], box: [100, 100, 500, 500], confidence: 1 },
    { label: "cup", point: [700, 700], box: [600, 600, 800, 800], confidence: 1 },
  ],
};

const REQUEST = { provider: "openai", apiKey: "key", image: "frame" } as const;

function createLookup(outlines: (Coordinates[] | null)[]) {
  const asked: OutlineTarget[][] = [];
  const lookup = addDeviceOutlines(
    async () => RESPONSE,
    async (_image, targets) => {
      asked.push([...targets]);

      return outlines;
    },
  );

  return { asked, lookup };
}

describe("addDeviceOutlines", () => {
  test("cuts only the labels that asked for an outline", async () => {
    const { asked, lookup } = createLookup([OUTLINE]);
    const response = await lookup({ ...REQUEST, labels: ["Mug", "cup"], outlineLabels: ["Mug"] });

    expect(asked).toMatchObject([[{ label: "mug", point: [300, 300] }]]);
    expect(response.found[0]?.["outline"]).toEqual(OUTLINE);
    expect(response.found[1]?.["outline"]).toBeUndefined();
  });

  test("does no work when nothing needs an outline", async () => {
    const { asked, lookup } = createLookup([]);

    expect(await lookup({ ...REQUEST, labels: ["mug"] })).toEqual(RESPONSE);
    expect(asked).toEqual([]);
  });

  test("turns a doubtful outline into a clean box", async () => {
    const { lookup } = createLookup([null]);
    const response = await lookup({ ...REQUEST, labels: ["mug"], outlineLabels: ["mug"] });
    const points = new Map(response.found.map((found) => [normalizeTarget(found.label), found]));
    const batch = buildDrawingBatch(
      "call",
      [{ kind: "outline", target: "mug", style: "normal" }],
      points,
      [],
    );

    expect(batch.drawings).toMatchObject([{ kind: "box" }]);
  });
});
