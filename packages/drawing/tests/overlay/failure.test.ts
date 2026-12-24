import { describe, expect, test } from "bun:test";

import { OverlayArgumentsSchema } from "@ovr/contracts/overlay/schema";

import { describeOverlayFailure } from "@ovr/drawing/overlay/failure";

describe("describeOverlayFailure", () => {
  test("passes the message of a pointing failure to the model", () => {
    expect(
      describeOverlayFailure(new Error("Gemini pointing request failed with status 403")),
    ).toEqual({
      error: expect.stringContaining("Gemini pointing request failed with status 403"),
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

  test("says when no figure is valid enough to draw", () => {
    const parsed = OverlayArgumentsSchema.safeParse({ ["shapes"]: [{ kind: "line" }] });

    expect(parsed.success).toBe(false);
    expect(describeOverlayFailure(parsed.error ?? null)).toEqual({
      error: expect.stringContaining("one valid freeform figure"),
    });
  });

  test("falls back to a generic reason for an error without a message", () => {
    expect(describeOverlayFailure(new Error(""))).toEqual({
      error: expect.stringContaining("Could not draw the camera mark"),
    });
  });
});
