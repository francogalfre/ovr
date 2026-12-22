import { describe, expect, test } from "bun:test";

import { describeOverlayFailure } from "@/overlay/failure";
import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";

describe("describeOverlayFailure", () => {
  test("passes the message of a pointing failure to the model", () => {
    expect(
      describeOverlayFailure(new Error("Gemini pointing request failed with status 403")),
    ).toEqual({
      error: "Gemini pointing request failed with status 403",
    });
  });

  test("names the item field that the overlay schema rejects", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      items: [{ kind: "label", target: "the dial" }],
    });

    expect(parsed.success).toBe(false);
    expect(describeOverlayFailure(parsed.error ?? null)).toEqual({
      error: expect.stringContaining("Overlay arguments are invalid: items.0.text"),
    });
  });

  test("names the out of range coordinate so the model can fix it", () => {
    const parsed = OverlayArgumentsSchema.safeParse({
      ["shapes"]: [
        {
          kind: "line",
          from: { x: -20, y: 100 },
          to: { x: 300, y: 300 },
        },
      ],
    });

    expect(parsed.success).toBe(false);
    expect(describeOverlayFailure(parsed.error ?? null)).toEqual({
      error: expect.stringContaining(
        "Overlay arguments are invalid: shapes.0.from.x Coordinates must be between 0 and 1000",
      ),
    });
  });

  test("falls back to a generic reason for an error without a message", () => {
    expect(describeOverlayFailure(new Error(""))).toEqual({
      error: "Could not draw the camera mark",
    });
  });
});
