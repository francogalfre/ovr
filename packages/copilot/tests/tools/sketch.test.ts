import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import { SQUARE_STROKES } from "@ovr/drawing/tests/screen/fakes";
import { createSketchLookup } from "@ovr/copilot/tools/lookup";
import { answerSketchToolCall } from "@ovr/copilot/tools/sketch";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

const SALAD = ["lettuce", "tomato", "onion", "cucumber", "olive", "cheese"];

function createSaladCall() {
  const drawings = SALAD.map((subject) => ({ subject, label: subject.toUpperCase() }));

  return createToolCall("sketch", { drawings });
}

describe("answerSketchToolCall", () => {
  test("draws a salad of six with labels in one model request", async () => {
    const urls: string[] = [];
    const answer = JSON.stringify({
      drawings: SALAD.map((_, index) => ({ index, strokes: SQUARE_STROKES })),
    });
    const harness = createToolHarness({
      findSketch: createSketchLookup({
        loadLibrary: async () => ({}),
        logger: NOOP_LOGGER,
        fetch: async (url) => {
          urls.push(url);

          return Response.json({ candidates: [{ content: { parts: [{ text: answer }] } }] });
        },
      }),
    });

    const output = await answerSketchToolCall(createSaladCall(), harness.dependencies);
    const entries = harness.drawingStore.getDrawings();

    expect(urls).toHaveLength(1);
    expect(output).toEqual({ drawn: SALAD, missing: [] });
    expect(entries).toHaveLength(6);
    expect(entries.every((entry) => entry.expiresAtInMilliseconds === null)).toBe(true);
    expect(
      entries.map((entry) =>
        entry.drawing.kind === "figure" && entry.drawing.figures[0]?.kind === "sketch"
          ? entry.drawing.figures[0].label
          : null,
      ),
    ).toEqual(SALAD.map((subject) => subject.toUpperCase()));
  });

  test("draws the rest when one drawing has no stroke and reports extras", async () => {
    const harness = createToolHarness({
      findSketch: async () => ({ drawings: [SQUARE_STROKES, [], SQUARE_STROKES] }),
    });
    const drawings = [...SALAD, "egg"].map((subject) => ({ subject }));

    const output = await answerSketchToolCall(
      createToolCall("sketch", { drawings }),
      harness.dependencies,
    );

    expect(output).toEqual({
      drawn: ["lettuce", "onion"],
      missing: ["tomato", "cucumber", "olive", "cheese", "egg"],
    });
  });

  test("accepts loose arguments", async () => {
    const harness = createToolHarness();

    const output = await answerSketchToolCall(
      createToolCall("sketch", {
        drawings: ["a cat", { subject: "x".repeat(500), label: 7 }, { label: "nothing" }],
        placement: "corner",
        size: "huge",
        at: { x: 4000, y: -1 },
      }),
      harness.dependencies,
    );

    expect(output).toEqual({ drawn: ["a cat", "x".repeat(120)], missing: [] });
    expect(harness.sketchRequests).toHaveLength(1);
  });

  test("rejects a call without any subject without calling the lookup", async () => {
    const harness = createToolHarness();

    const output = await answerSketchToolCall(
      createToolCall("sketch", { drawings: [{ label: "x" }] }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: expect.stringContaining("Sketch arguments are invalid") });
    expect(harness.sketchRequests).toEqual([]);
  });

  test.each([
    ["Gemini rate limit reached (rate_limited, status 429)", "rate limit reached"],
    ["Gemini answer request failed (timeout)", "timeout"],
    ["OpenAI answer request failed (network)", "network failure"],
    ["This Gemini key has no access to the model (model_unavailable, status 404)", "no access"],
    ["Gemini request failed (request_failed, status 503)", "overloaded"],
    ["Sketch answer is malformed", "unreadable answer"],
    ["Sketch answer has no drawable strokes", "the drawing came back empty"],
  ])("tells the model the reason of %s", async (message, reason) => {
    const harness = createToolHarness({
      findSketch: async () => {
        throw new Error(message);
      },
    });

    const output = await answerSketchToolCall(
      createToolCall("sketch", { drawings: [{ subject: "a cat" }] }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: expect.stringContaining(reason) });
    expect(harness.drawingStore.getDrawings()).toEqual([]);
  });
});
