import { describe, expect, test } from "bun:test";

import { handleOverlayToolCall } from "@ovr/drawing/overlay/tool";

import { createHarness, pointFound } from "@ovr/drawing/tests/overlay/harness";

function mark(targets: readonly string[]) {
  const harness = createHarness({ found: [pointFound("pliers", 200, 200)] });
  const items = targets.map((target) => ({ kind: "ring", target }));

  return handleOverlayToolCall(
    { callId: "call-1", name: "overlay", arguments: { items } },
    harness.dependencies,
  );
}

describe("missing marks", () => {
  test("answers with an error when nothing could be drawn", async () => {
    const output = await mark(["cutter"]);

    expect(output.error).toContain("Nothing was drawn");
    expect(output.error).toContain("cutter");
  });

  test("gives the reason without an error when part of it was drawn", async () => {
    const output = await mark(["pliers", "cutter"]);

    expect(output.error).toBeUndefined();
    expect(output.reason).toContain("cutter");
  });
});
