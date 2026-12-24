import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { RequestedDrawing } from "@ovr/contracts/sketch/schema";
import type { PictureLibrary } from "@ovr/drawing/library/schema";
import { createSketchLookup } from "@ovr/copilot/tools/lookup";

const TOMATO_PATH = "M10 10 L20 20";

const SEED_PATH = "M30 30 L31 31 Z";

const LIBRARY: PictureLibrary = { "🍅": { lines: [TOMATO_PATH], fills: [SEED_PATH] } };

const LETTUCE_STROKE = { path: "M1 1 L2 2", color: "white" } as const;

function request(emoji: string | undefined, subject = "a thing"): RequestedDrawing {
  return { subject, label: undefined, emoji, color: "red" };
}

function createLookup(answer: () => Response) {
  const bodies: string[] = [];
  const lookup = createSketchLookup({
    loadLibrary: async () => LIBRARY,
    logger: NOOP_LOGGER,
    fetch: async (_url, options) => {
      bodies.push(String(options.body));

      return answer();
    },
  });

  return {
    bodies,
    find: (drawings: RequestedDrawing[]) =>
      lookup({ provider: "openai", apiKey: "test-key", drawings }),
  };
}

function answerLettuce(): Response {
  const text = JSON.stringify({ drawings: [{ index: 0, strokes: [LETTUCE_STROKE] }] });

  return Response.json({
    output: [{ type: "message", content: [{ type: "output_text", text }] }],
  });
}

describe("createSketchLookup", () => {
  test("draws a known emoji in the asked ink without a model request", async () => {
    const { bodies, find } = createLookup(answerLettuce);

    const answer = await find([request("🍅\uFE0F")]);

    expect(answer.drawings).toEqual([
      [
        { path: TOMATO_PATH, color: "red" },
        { path: SEED_PATH, color: "red", isFilled: true },
      ],
    ]);
    expect(bodies).toEqual([]);
  });

  test("asks the model only for what the library does not have, in order", async () => {
    const { bodies, find } = createLookup(answerLettuce);

    const answer = await find([request("🥬", "a lettuce"), request("🍅", "a tomato")]);

    expect(answer.drawings[0]).toEqual([LETTUCE_STROKE]);
    expect(answer.drawings[1]).toHaveLength(2);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain("a lettuce");
    expect(bodies[0]).not.toContain("0. a tomato");
  });

  test("keeps the ready drawings when the model fails", async () => {
    const { find } = createLookup(() => new Response(null, { status: 500 }));

    const answer = await find([request("🍅"), request(undefined)]);

    expect(answer.drawings.map((strokes) => strokes.length)).toEqual([2, 0]);
  });

  test("treats a word that is no emoji as an unknown drawing", async () => {
    const { bodies, find } = createLookup(answerLettuce);

    const answer = await find([request("constructor", "a lettuce")]);

    expect(answer.drawings).toEqual([[LETTUCE_STROKE]]);
    expect(bodies).toHaveLength(1);
  });

  test("fails when nothing is ready and the model fails", async () => {
    const { find } = createLookup(() => new Response(null, { status: 500 }));

    await expect(find([request(undefined)])).rejects.toThrow("status 500");
  });
});
