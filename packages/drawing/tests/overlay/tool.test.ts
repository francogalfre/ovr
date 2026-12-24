import { describe, expect, test } from "bun:test";

import type { LiveToolCall } from "@ovr/contracts/live/contract";
import { OVERLAY_TOOL_DEFINITION } from "@ovr/shared/tools/overlay";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";

import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";
import { createDrawingStore } from "@ovr/drawing/overlay/store";
import { handleOverlayToolCall } from "@ovr/drawing/overlay/tool";

import {
  createHarness,
  DEFAULT_IMAGE_BASE64,
  DEFAULT_IMAGE_BYTES,
  pointFound,
} from "@ovr/drawing/tests/overlay/harness";
import { API_KEY } from "@ovr/drawing/tests/point/fakes";

describe("overlay tool", () => {
  test("declares the overlay tool with short target guidance and six item limit", () => {
    expect(OVERLAY_TOOL_DEFINITION.name).toBe("overlay");
    expect(OVERLAY_TOOL_DEFINITION.description).toContain("short visual targets");
    expect(JSON.stringify(OVERLAY_TOOL_DEFINITION.parameters)).toContain('"maxItems":6');
  });

  test("tells the model it can draw freely with figures in 0 to 1000 coordinates", () => {
    expect(OVERLAY_TOOL_DEFINITION.description).toContain("never a line");
    expect(OVERLAY_TOOL_DEFINITION.description).toContain("0 to 1000");
    expect(OVERLAY_TOOL_DEFINITION.description).toContain("smiley");
    expect(JSON.stringify(OVERLAY_TOOL_DEFINITION.parameters)).toContain('"maxItems":24');
  });

  test("tells the model that an arrow can have one target and labels need text", () => {
    const itemProperties = JSON.stringify(OVERLAY_TOOL_DEFINITION.parameters);

    expect(itemProperties).toContain("Leave it out to point at target");
    expect(itemProperties).toContain("Required for a label");
  });

  test("draws ring, arrow, box and label from one capture and one point lookup", async () => {
    const harness = createHarness({
      found: [
        pointFound("the short screw", 250, 500),
        pointFound("the screw", 100, 200),
        pointFound("the hole", 300, 400),
        pointFound("the left panel", 600, 700, [100, 150, 400, 550]),
        pointFound("the dial", 800, 900),
      ],
    });
    const toolCall: LiveToolCall = {
      callId: "call-1",
      name: "overlay",
      arguments: {
        items: [
          { kind: "ring", target: "the short screw" },
          { kind: "arrow", target: "the screw", to: "the hole" },
          { kind: "box", target: "the left panel" },
          { kind: "label", target: "the dial", text: "Step 2", style: "error" },
        ],
      },
    };

    const output = await handleOverlayToolCall(toolCall, harness.dependencies);

    expect(harness.capturedWidths).toEqual([OVERLAY_CAPTURE_WIDTH_IN_PIXELS]);
    expect(harness.pointRequests).toEqual([
      {
        provider: "gemini",
        apiKey: API_KEY,
        image: DEFAULT_IMAGE_BASE64,
        labels: ["the short screw", "the screw", "the hole", "the left panel", "the dial"],
      },
    ]);
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing)).toEqual([
      {
        id: "call-1-ring-1",
        kind: "ring",
        style: "normal",
        target: "the short screw",
        center: { x: 500, y: 250 },
      },
      {
        id: "call-1-arrow-2",
        kind: "arrow",
        color: "yellow",
        style: "normal",
        target: "the screw",
        toTarget: "the hole",
        from: { x: 200, y: 100 },
        to: { x: 400, y: 300 },
      },
      {
        id: "call-1-box-3",
        kind: "box",
        color: "blue",
        style: "normal",
        target: "the left panel",
        box: { x: 150, y: 100, width: 400, height: 300 },
      },
      {
        id: "call-1-label-4",
        kind: "label",
        style: "error",
        target: "the dial",
        point: { x: 900, y: 800 },
        text: "Step 2",
      },
    ]);
    expect(output).toEqual({
      drawn: ["call-1-ring-1", "call-1-arrow-2", "call-1-box-3", "call-1-label-4"],
      missing: [],
    });
  });

  test("reports missing targets and skips marks that need them", async () => {
    const harness = createHarness({
      found: [
        pointFound("the short screw", 250, 500),
        pointFound("the screw", 100, 200),
        pointFound("the left panel", 600, 700),
      ],
    });

    const output = await handleOverlayToolCall(
      {
        callId: "call-2",
        name: "overlay",
        arguments: {
          items: [
            { kind: "ring", target: "the short screw" },
            { kind: "ring", target: "the hex nut" },
            { kind: "arrow", target: "the screw", to: "the wrong hole" },
            { kind: "box", target: "the left panel" },
            { kind: "label", target: "the dial", text: "Step 2" },
          ],
        },
      },
      harness.dependencies,
    );

    expect(output).toEqual({
      drawn: ["call-2-ring-1"],
      missing: ["the hex nut", "the wrong hole", "the left panel", "the dial"],
      reason: expect.stringContaining("the hex nut"),
    });
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing.id)).toEqual([
      "call-2-ring-1",
    ]);
  });

  test("batches point lookups to at most eight labels", async () => {
    const drawingStore = createDrawingStore(() => 0);
    const requestedBatches: string[][] = [];
    const items = [1, 2, 3, 4, 5, 6].map((number) => ({
      kind: "arrow",
      target: `part ${number}`,
      to: `slot ${number}`,
    }));
    const dependencies: OverlayToolDependencies = {
      provider: "gemini",
      apiKey: API_KEY,
      drawingStore,
      capture: async () => new Blob([new Uint8Array(DEFAULT_IMAGE_BYTES)], { type: "image/jpeg" }),
      findPoints: async (request) => {
        requestedBatches.push(request.labels);
        return {
          found: request.labels.map((label) => pointFound(label, 500, 500)),
        };
      },
    };

    const output = await handleOverlayToolCall(
      { callId: "call-3", name: "overlay", arguments: { items } },
      dependencies,
    );

    expect(requestedBatches.map((labels) => labels.length)).toEqual([8, 4]);
    expect(output.drawn).toHaveLength(6);
    expect(output.missing).toEqual([]);
  });

  test("rejects more than six items before capturing", async () => {
    const harness = createHarness();
    const items = [1, 2, 3, 4, 5, 6, 7].map((number) => ({
      kind: "ring",
      target: `object ${number}`,
    }));

    await expect(
      handleOverlayToolCall(
        { callId: "call-4", name: "overlay", arguments: { items } },
        harness.dependencies,
      ),
    ).rejects.toThrow();
    expect(harness.capturedWidths).toEqual([]);
    expect(harness.pointRequests).toEqual([]);
  });

  test("requires a target for arrows and text for labels", async () => {
    const harness = createHarness();

    await expect(
      handleOverlayToolCall(
        {
          callId: "call-5",
          name: "overlay",
          arguments: { items: [{ kind: "arrow", to: "the screw" }] },
        },
        harness.dependencies,
      ),
    ).rejects.toThrow();
    await expect(
      handleOverlayToolCall(
        {
          callId: "call-6",
          name: "overlay",
          arguments: { items: [{ kind: "label", target: "the dial" }] },
        },
        harness.dependencies,
      ),
    ).rejects.toThrow();
    expect(harness.capturedWidths).toEqual([]);
  });
});

describe("overlay tool lifetime", () => {
  const ringCall: LiveToolCall = {
    callId: "call-1",
    name: "overlay",
    arguments: { items: [{ kind: "ring", target: "the screw" }] },
  };

  test("fades marks after the lifetime unless the user asks to keep them", async () => {
    const found = [pointFound("the screw", 100, 200)];
    const fading = createHarness({ found });
    const kept = createHarness({ found });

    await handleOverlayToolCall(ringCall, fading.dependencies);
    await handleOverlayToolCall(
      { ...ringCall, arguments: { ...ringCall.arguments, keep: true } },
      kept.dependencies,
    );
    fading.drawingStore.removeExpiredDrawings(31_000);
    kept.drawingStore.removeExpiredDrawings(31_000);

    expect(fading.drawingStore.getDrawings()).toHaveLength(0);
    expect(kept.drawingStore.getDrawings()).toHaveLength(1);
  });

  test("hands the captured frame to tracking once", async () => {
    const harness = createHarness({ found: [pointFound("the screw", 100, 200)] });
    const reference = { width: 1, height: 1, pixels: new Uint8Array(1) };

    await handleOverlayToolCall(ringCall, {
      ...harness.dependencies,
      captureReference: () => reference,
    });

    expect(harness.drawingStore.takeReference("call-1-ring-1")).toBe(reference);
    expect(harness.drawingStore.takeReference("call-1-ring-1")).toBeNull();
  });
});
