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
    expect(parsed.data?.["shapes"]).toHaveLength(9);
    expect(parsed.data?.["shapes"]?.[0]).toEqual({
      kind: "path",
      points: [
        { x: 100, y: 100 },
        { x: 400, y: 300 },
      ],
      closed: false,
      smooth: false,
      color: "signal",
      width: "medium",
    });
  });

  test("rejects coordinates outside the 0 to 1000 range", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      ["shapes"]: [
        {
          kind: "path",
          points: [
            { x: 1200, y: 100 },
            { x: 400, y: 300 },
          ],
        },
      ],
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.path.join(".")).toBe("shapes.0.points.0.x");
    expect(parsed.error?.issues[0]?.message).toBe("Coordinates must be between 0 and 1000");
  });

  test("rejects a circle radius outside the allowed range", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      ["shapes"]: [{ kind: "circle", center: { x: 500, y: 500 }, radius: 0 }],
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toBe("Radius must be between 5 and 1000");
  });

  test("caps the number of path points", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      ["shapes"]: [
        {
          kind: "path",
          points: Array.from({ length: MAXIMUM_PATH_POINT_COUNT + 1 }, () => ({
            x: 500,
            y: 500,
          })),
        },
      ],
    });

    expect(parsed.success).toBe(false);
  });

  test("caps the number of figures in one call", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      ["shapes"]: Array.from({ length: MAXIMUM_FIGURE_COUNT + 1 }, () => ({
        kind: "star",
        at: { x: 500, y: 500 },
        size: 100,
      })),
    });

    expect(parsed.success).toBe(false);
  });

  test("rejects a call with neither items nor figures", () => {
    const parsed = OverlayArgumentsSchema.safeParse({});

    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues[0]?.message).toContain("Draw at least one item");
  });
});
