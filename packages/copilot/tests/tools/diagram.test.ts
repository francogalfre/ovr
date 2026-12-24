import { describe, expect, test } from "bun:test";

import type { JsonObject } from "@ovr/contracts/live/contract";
import { renderDrawingEntries } from "@ovr/drawing/overlay/render";
import { computeNextDrawingWork } from "@ovr/drawing/overlay/work";
import { doesDrawingTrack } from "@ovr/vision/tracking/eligibility";
import { listDrawingTargets } from "@ovr/vision/tracking/targets";
import {
  createFakeDrawingSurface,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";
import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const DIAGRAM: JsonObject = {
  nodes: [
    { id: "a", label: "Usuario" },
    { id: "b", label: "Modelo" },
  ],
  links: [{ from: "a", to: "b" }],
};

async function draw(
  harness: ReturnType<typeof createToolHarness>,
  callId: string,
  name: string,
  argumentsObject: JsonObject,
) {
  const toolCall = { ...createToolCall(name, argumentsObject), callId };

  return answerToolCall(toolCall, harness.dependencies);
}

function listIds(harness: ReturnType<typeof createToolHarness>): string[] {
  return harness.drawingStore.getDrawings().map((entry) => entry.drawing.id);
}

describe("diagram tool", () => {
  test("draws at once without capturing, pointing or asking a model", async () => {
    const harness = createToolHarness();

    const output = await draw(harness, "one", "diagram", DIAGRAM);

    expect(output).toEqual({ drawn: ["Usuario", "Modelo"], linkCount: 1, missing: [] });
    expect(harness.capturedWidths).toEqual([]);
    expect(harness.pointRequests).toEqual([]);
    expect(harness.sketchRequests).toEqual([]);
    expect(harness.drawingStore.getDrawings()[0]?.expiresAtInMilliseconds).toBeNull();
  });

  test("answers one box with an error the model can act on", async () => {
    const harness = createToolHarness();

    const output = await draw(harness, "one", "diagram", { nodes: [{ label: "Alone" }] });

    expect(output).toEqual({ error: expect.stringContaining("two to eight nodes") });
  });

  test("replaces the diagram and unplaced sketches but keeps marks and placed sketches", async () => {
    const harness = createToolHarness();
    await draw(harness, "mark", "overlay", {
      ["shapes"]: [{ kind: "circle", center: { x: 500, y: 500 }, radius: 100 }],
    });
    await draw(harness, "loose", "sketch", { drawings: ["an onion"] });
    await draw(harness, "spot", "sketch", { drawings: ["a knife"], at: { x: 100, y: 100 } });

    await draw(harness, "first", "diagram", DIAGRAM);
    await draw(harness, "second", "diagram", DIAGRAM);

    expect(listIds(harness)).toEqual(["mark-figure-1", "spot-sketch-1", "second-diagram"]);
  });

  test("is replaced by a sketch without a spot and kept by one with a spot", async () => {
    const harness = createToolHarness();
    await draw(harness, "first", "diagram", DIAGRAM);

    await draw(harness, "spot", "sketch", { drawings: ["a knife"], at: { x: 100, y: 100 } });

    expect(listIds(harness)).toEqual(["first-diagram", "spot-sketch-1"]);

    await draw(harness, "loose", "sketch", { drawings: ["an onion"] });

    expect(listIds(harness)).toEqual(["spot-sketch-1", "loose-sketch-1"]);
  });

  test("is removed by clear and ignored by tracking", async () => {
    const harness = createToolHarness();
    await draw(harness, "one", "diagram", DIAGRAM);
    const drawing = harness.drawingStore.getDrawings()[0]?.drawing;

    expect(drawing && doesDrawingTrack(drawing)).toBe(false);
    expect(drawing && listDrawingTargets(drawing)).toEqual([]);

    await draw(harness, "two", "clear", {});

    expect(listIds(harness)).toEqual([]);
  });

  test("animates for less than 900 ms and shows everything under reduced motion", async () => {
    const harness = createToolHarness();
    await draw(harness, "one", "diagram", DIAGRAM);
    const entries = harness.drawingStore.getDrawings();
    const surface = createFakeDrawingSurface();

    renderDrawingEntries(entries, {
      surface,
      projection: {
        videoSize: { width: 1280, height: 720 },
        canvasSize: { width: 1280, height: 720 },
        isMirrored: true,
      },
      palette: TEST_PALETTE,
      createPath: createFakePath,
      nowInMilliseconds: 0,
      prefersReducedMotion: true,
    });

    expect(surface.texts.map((entry) => entry.text)).toEqual(["Usuario", "Modelo"]);
    expect(surface.globalAlphaValues).not.toContain(0);
    expect(computeNextDrawingWork(entries, 800, false).shouldAnimate).toBe(true);
    expect(computeNextDrawingWork(entries, 900, false).shouldAnimate).toBe(false);
  });
});
