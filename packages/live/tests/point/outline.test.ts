import { describe, expect, test } from "bun:test";

import { MAXIMUM_OUTLINE_POINT_COUNT } from "@ovr/contracts/point/limits";
import type { Coordinates, PointRequest } from "@ovr/contracts/point/schema";
import { parseModelAnswer } from "@ovr/live/point/answer";
import { keepUsableOutline } from "@ovr/live/point/outline";
import { findPoints } from "@ovr/live/point/point";
import { API_KEY, VALID_IMAGE, createFakeGateway } from "@tests/point/fakes";

const OCTAGON: Coordinates[] = [
  [300, 400],
  [300, 600],
  [400, 700],
  [600, 700],
  [700, 600],
  [700, 400],
  [600, 300],
  [400, 300],
];

const CENTER: Coordinates = [500, 500];

function answerWith(outline: ReadonlyArray<string | readonly number[]>): string {
  return JSON.stringify({
    found: [{ label: "mug", point: [500, 500], box: [300, 300, 700, 700], outline, confidence: 1 }],
  });
}

function scale(points: readonly Coordinates[], factor: number): Coordinates[] {
  return points.map(([y, x]) => [500 + (y - 500) * factor, 500 + (x - 500) * factor]);
}

describe("keepUsableOutline", () => {
  test("keeps a simple contour and drops a repeated closing point", () => {
    expect(keepUsableOutline([...OCTAGON, [300, 400]], CENTER)).toEqual(OCTAGON);
  });

  test("rejects a contour with too few points", () => {
    expect(keepUsableOutline(OCTAGON.slice(0, 7), CENTER)).toBeNull();
  });

  test("rejects a self-crossing contour", () => {
    const [first, second, third, ...rest] = OCTAGON;
    const crossed = [first, third, second, ...rest].filter((point) => point !== undefined);

    expect(keepUsableOutline(crossed, CENTER)).toBeNull();
  });

  test("rejects a contour that touches itself", () => {
    const pinched: Coordinates[] = [...OCTAGON.slice(0, 7), [300, 500]];

    expect(keepUsableOutline(pinched, CENTER)).toBeNull();
  });

  test("rejects a tiny contour", () => {
    expect(keepUsableOutline(scale(OCTAGON, 0.05), CENTER)).toBeNull();
  });

  test("rejects the contour of another object", () => {
    expect(keepUsableOutline(OCTAGON, [500, 900])).toBeNull();
  });

  test("rejects a contour that covers almost the whole frame", () => {
    expect(keepUsableOutline(scale(OCTAGON, 2.45), CENTER)).toBeNull();
  });
});

describe("parseModelAnswer with an outline", () => {
  test("keeps a usable outline inside the frame", () => {
    expect(parseModelAnswer(answerWith(OCTAGON)).found[0]?.["outline"]).toEqual(OCTAGON);
  });

  test.each([
    ["an empty outline", []],
    ["a malformed outline", [[1], "x"]],
    ["too many points", Array.from({ length: MAXIMUM_OUTLINE_POINT_COUNT + 1 }, () => [1, 1])],
  ])("keeps the box and drops %s", (_name, outline) => {
    const [found] = parseModelAnswer(answerWith(outline)).found;

    expect(found?.box).toEqual([300, 300, 700, 700]);
    expect(found?.["outline"]).toBeUndefined();
  });
});

describe("findPoints with outline labels", () => {
  test("asks for outlines only when a label needs one", async () => {
    const gateway = createFakeGateway({ answerText: answerWith(OCTAGON), status: 200 });
    const request: PointRequest = {
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["mug"],
    };

    await findPoints(request);
    await findPoints({ ...request, outlineLabels: ["mug"] });

    expect(gateway.capturedBodies).toHaveLength(2);
    expect(gateway.capturedBodies[0]).not.toContain("outline");
    expect(gateway.capturedBodies[1]).toContain("outline");
  });
});
