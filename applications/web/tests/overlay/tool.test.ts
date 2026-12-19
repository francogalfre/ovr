import { describe, expect, test } from "bun:test";

import type { LiveToolCall } from "@/live/contract";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@/overlay/limits";
import type {
  DrawingStore,
  OverlayCapture,
  OverlayPointLookup,
  OverlayPointRequest,
  OverlayToolDependencies,
} from "@/overlay/schema";
import { createDrawingStore } from "@/overlay/store";
import {
  OVERLAY_TOOL_DEFINITION,
  createOverlayPointLookup,
  handleOverlayToolCall,
} from "@/overlay/tool";
import type { Box, PointFound } from "@/point/schema";

import { API_KEY, createFakeGateway } from "@tests/point/fakes";

const DEFAULT_IMAGE_BYTES = [1, 2, 3];

const DEFAULT_IMAGE_BASE64 = "AQID";

function pointFound(label: string, y: number, x: number, box?: Box): PointFound {
  const found: PointFound = { label, point: [y, x], confidence: 1 };

  if (box !== undefined) {
    return { ...found, box };
  }

  return found;
}

type HarnessOptions = {
  found?: PointFound[];
  imageBytes?: number[];
};

type OverlayTestHarness = {
  drawingStore: DrawingStore;
  capturedWidths: number[];
  pointRequests: OverlayPointRequest[];
  dependencies: OverlayToolDependencies;
};

function createHarness(options: HarnessOptions = {}): OverlayTestHarness {
  const drawingStore = createDrawingStore(() => 0);
  const capturedWidths: number[] = [];
  const pointRequests: OverlayPointRequest[] = [];
  const imageBytes = options.imageBytes ?? DEFAULT_IMAGE_BYTES;
  const found = options.found ?? [];
  const capture: OverlayCapture = async (widthInPixels) => {
    capturedWidths.push(widthInPixels);
    return new Blob([new Uint8Array(imageBytes)], { type: "image/jpeg" });
  };
  const findPoints: OverlayPointLookup = async (request) => {
    pointRequests.push(request);
    return { found };
  };

  return {
    drawingStore,
    capturedWidths,
    pointRequests,
    dependencies: { apiKey: API_KEY, drawingStore, capture, findPoints },
  };
}

describe("overlay tool", () => {
  test("declares the overlay tool with short target guidance and six item limit", () => {
    expect(OVERLAY_TOOL_DEFINITION.name).toBe("overlay");
    expect(OVERLAY_TOOL_DEFINITION.description).toContain("short visual targets");
    expect(JSON.stringify(OVERLAY_TOOL_DEFINITION.parameters)).toContain('"maxItems":6');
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
        style: "normal",
        target: "the screw",
        toTarget: "the hole",
        from: { x: 200, y: 100 },
        to: { x: 400, y: 300 },
      },
      {
        id: "call-1-box-3",
        kind: "box",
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

  test("requires to for arrows and text for labels", async () => {
    const harness = createHarness();

    await expect(
      handleOverlayToolCall(
        {
          callId: "call-5",
          name: "overlay",
          arguments: { items: [{ kind: "arrow", target: "the screw" }] },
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
});
