import { describe, expect, test } from "bun:test";

import { MAXIMUM_FIGURE_COUNT, MAXIMUM_PATH_POINT_COUNT } from "@ovr/contracts/overlay/limits";
import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";

describe("overlay figure schema", () => {
  test("accepts freeform figures without pointing items and fills defaults", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      ["shapes"]: [
        {
          kind: "path",
          points: [
            { x: 100, y: 100 },
            { x: 400, y: 300 },
          ],
        },
        { kind: "circle", center: { x: 500, y: 500 }, radius: 120 },
        { kind: "line", from: { x: 100, y: 200 }, to: { x: 300, y: 400 } },
        { kind: "text", at: { x: 500, y: 800 }, text: "add the screw" },
        { kind: "smiley", at: { x: 500, y: 500 }, size: 120 },
        { kind: "checkmark", at: { x: 500, y: 500 }, size: 120 },
        { kind: "cross", at: { x: 500, y: 500 }, size: 120 },
        { kind: "star", at: { x: 500, y: 500 }, size: 120 },
        { kind: "underline", at: { x: 500, y: 500 }, size: 120 },
      ],
    });

    expect(parsed.success).toBe(true);
    expect(parsed.data?.items).toEqual([]);
    expect(parsed.data?.["shapes"]?.figures).toHaveLength(9);
    expect(parsed.data?.["shapes"]?.figures[0]).toEqual({
      kind: "path",
      points: [
        { x: 100, y: 100 },
        { x: 400, y: 300 },
      ],
      closed: false,
      smooth: false,
      color: "white",
      width: "medium",
    });
  });

  test("clamps coordinates, radius and composite size into range", () => {
    const parsed = OverlayArgumentsSchema.parse({
      ["shapes"]: [
        { kind: "circle", center: { x: 1200, y: -30 }, radius: 0 },
        { kind: "star", at: { x: 500, y: 500 }, size: 5000 },
      ],
    });

    expect(parsed["shapes"]?.figures).toMatchObject([
      { center: { x: 1000, y: 0 }, radius: 5 },
      { size: 1000 },
    ]);
  });

  test("truncates long text, labels and point lists", () => {
    const parsed = OverlayArgumentsSchema.parse({
      ["shapes"]: [
        { kind: "text", at: { x: 1, y: 1 }, text: "a".repeat(500), textSize: "huge" },
        {
          kind: "path",
          label: "b".repeat(500),
          points: Array.from({ length: MAXIMUM_PATH_POINT_COUNT + 5 }, () => ({ x: 5, y: 5 })),
        },
      ],
    });
    const [text, path] = parsed["shapes"]?.figures ?? [];

    expect(text).toMatchObject({ text: "a".repeat(60), textSize: "medium" });
    expect(path).toMatchObject({ label: "b".repeat(40) });
    expect(path?.kind === "path" ? path.points : []).toHaveLength(MAXIMUM_PATH_POINT_COUNT);
  });

  test("drops invalid and extra figures and counts them", () => {
    const star = { kind: "star", at: { x: 500, y: 500 }, size: 100 };
    const parsed = OverlayArgumentsSchema.parse({
      ["shapes"]: [
        { kind: "sketch" },
        ...Array.from({ length: MAXIMUM_FIGURE_COUNT + 1 }, () => star),
      ],
    });

    expect(parsed["shapes"]?.figures).toHaveLength(MAXIMUM_FIGURE_COUNT);
    expect(parsed["shapes"]?.droppedCount).toBe(2);
  });

  test("rejects a call with neither items nor figures", () => {
    const parsed = OverlayArgumentsSchema.safeParse({});

    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toContain("Draw at least one item");
  });
});
