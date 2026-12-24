import { describe, expect, test } from "bun:test";

import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";
import { answerOverlayToolCall, handleOverlayToolCall } from "@ovr/drawing/overlay/tool";
import { createOverlayPointLookup } from "@ovr/drawing/overlay/lookup";

import { createHarness } from "@ovr/drawing/tests/overlay/harness";
import { API_KEY, createFakeGateway } from "@ovr/drawing/tests/point/fakes";

describe("overlay tool answers", () => {
  test("looks up points through findPoints with the user's key and no Worker", async () => {
    const answer = {
      found: [{ label: "the short screw", point: [250, 500], confidence: 0.9 }],
    };
    const gateway = createFakeGateway({ answerText: JSON.stringify(answer), status: 200 });
    const harness = createHarness({ imageBytes: [0, 0, 0] });
    const dependencies: OverlayToolDependencies = {
      ...harness.dependencies,
      apiKey: API_KEY,
      findPoints: createOverlayPointLookup(gateway.fetch),
    };

    const output = await handleOverlayToolCall(
      {
        callId: "call-7",
        name: "overlay",
        arguments: { items: [{ kind: "ring", target: "the short screw" }] },
      },
      dependencies,
    );

    expect(output).toEqual({ drawn: ["call-7-ring-1"], missing: [] });
    expect(gateway.capturedUrls).toHaveLength(1);
    expect(gateway.capturedUrls[0]).not.toContain("/api/");
    expect(gateway.capturedUrls[0]).not.toContain(API_KEY);
    expect(gateway.capturedHeaders[0]?.get("x-goog-api-key")).toBe(API_KEY);
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing)).toEqual([
      {
        id: "call-7-ring-1",
        kind: "ring",
        style: "normal",
        target: "the short screw",
        center: { x: 500, y: 250 },
      },
    ]);
  });

  test("draws every kind from a model answer whose labels differ in article, case and punctuation", async () => {
    const answer = {
      found: [
        { label: "Short screw", point: [250, 500], confidence: 0.9 },
        { label: "screw", point: [100, 200], confidence: 0.9 },
        { label: "hole", point: [300, 400], confidence: 0.9 },
        { label: "left panel.", point: [600, 700], box: [100, 150, 400, 550], confidence: 0.9 },
        { label: "dial", point: [800, 900], confidence: 0.9 },
      ],
    };
    const gateway = createFakeGateway({ answerText: JSON.stringify(answer), status: 200 });
    const harness = createHarness();
    const dependencies: OverlayToolDependencies = {
      ...harness.dependencies,
      findPoints: createOverlayPointLookup(gateway.fetch),
    };

    const output = await answerOverlayToolCall(
      {
        callId: "call-10",
        name: "overlay",
        arguments: {
          items: [
            { kind: "ring", target: "the short screw" },
            { kind: "arrow", target: "the screw", to: "the hole" },
            { kind: "box", target: "The left panel" },
            { kind: "label", target: "the dial", text: "Step 2" },
          ],
        },
      },
      dependencies,
    );

    expect(output).toEqual({
      drawn: ["call-10-ring-1", "call-10-arrow-2", "call-10-box-3", "call-10-label-4"],
      missing: [],
    });
    expect(harness.drawingStore.getDrawings().map((entry) => entry.drawing.kind)).toEqual([
      "ring",
      "arrow",
      "box",
      "label",
    ]);
  });

  test("answers with the real reason when the pointing request fails", async () => {
    const harness = createHarness();

    const output = await answerOverlayToolCall(
      {
        callId: "call-8",
        name: "overlay",
        arguments: { items: [{ kind: "ring", target: "the short screw" }] },
      },
      {
        ...harness.dependencies,
        findPoints: async () => {
          throw new Error("Gemini pointing request failed with status 403");
        },
      },
    );

    expect(output).toEqual({
      error: expect.stringContaining("Gemini pointing request failed with status 403"),
    });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });

  test("answers with the field that breaks the schema when an arrow has no target", async () => {
    const harness = createHarness();

    const output = await answerOverlayToolCall(
      {
        callId: "call-9",
        name: "overlay",
        arguments: { items: [{ kind: "arrow", to: "the screw" }] },
      },
      harness.dependencies,
    );

    expect(output).toEqual({ error: expect.stringContaining("items.0.target") });
    expect(harness.capturedWidths).toEqual([]);
  });

  test("clamps figures, drops only the invalid ones and tells the model", async () => {
    const harness = createHarness();

    const output = await answerOverlayToolCall(
      {
        callId: "call-12",
        name: "overlay",
        arguments: {
          ["shapes"]: [
            { kind: "circle", center: { x: 1500, y: -4 }, radius: 4000, color: "teal" },
            { kind: "line", from: { x: 1, y: 1 } },
          ],
        },
      },
      harness.dependencies,
    );

    expect(output).toEqual({
      drawn: ["call-12-figure-1"],
      missing: [],
      droppedFigureCount: 1,
      reason: expect.stringContaining("use an arrow item"),
    });
    expect(harness.drawingStore.getDrawings()[0]?.drawing).toMatchObject({
      figures: [{ center: { x: 1000, y: 0 }, radius: 1000, color: "white", width: "medium" }],
    });
  });

  test("answers with a generic reason when the failure has no message", async () => {
    const harness = createHarness();

    const output = await answerOverlayToolCall(
      {
        callId: "call-11",
        name: "overlay",
        arguments: { items: [{ kind: "ring", target: "the short screw" }] },
      },
      {
        ...harness.dependencies,
        findPoints: async () => {
          throw "unexpected";
        },
      },
    );

    expect(output).toEqual({ error: expect.stringContaining("Could not draw the camera mark") });
  });
});
