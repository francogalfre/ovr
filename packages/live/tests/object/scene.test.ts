import { describe, expect, test } from "bun:test";
import { z } from "zod";

import { MAXIMUM_PIECE_COUNT } from "@ovr/contracts/object/limits";
import { parseSceneAnswer } from "@ovr/live/object/answer";
import { CAR_EXAMPLE, MUG_EXAMPLE } from "@ovr/live/object/examples";
import { SCENE_RESPONSE_SCHEMA } from "@ovr/live/object/format";
import { requestScene } from "@ovr/live/object/object";
import { buildScenePrompt } from "@ovr/live/object/prompt";

const JsonSchema = z.record(z.string(), z.unknown());

const BOX = { solid: "box", position: [0, 0, 0], size: [10, 10, 10], color: "gray" };

function answerWith(pieces: readonly object[]): string {
  return JSON.stringify({ pieces });
}

const ObjectNodeSchema = z.object({
  properties: z.record(z.string(), z.unknown()),
  required: z.array(z.string()),
  additionalProperties: z.literal(false),
});

function listObjectNodes(node: z.infer<typeof JsonSchema>): z.infer<typeof ObjectNodeSchema>[] {
  const children = Object.values(node).flatMap((child) => {
    const parsed = JsonSchema.safeParse(child);

    return parsed.success ? listObjectNodes(parsed.data) : [];
  });
  const own = ObjectNodeSchema.safeParse(node);

  return own.success ? [own.data, ...children] : children;
}

describe("parseSceneAnswer", () => {
  test("drops pieces it cannot build and clamps the rest", () => {
    const pieces = parseSceneAnswer(
      answerWith([
        { ...BOX, position: [900, 0, -900], color: "#A1b2C3", material: "lava" },
        { ...BOX, solid: "teapot" },
        { ...BOX, solid: "extrude", path: "M0 0 <script>" },
        { ...BOX, solid: "lathe", points: [[1, 2]] },
        { ...BOX, color: "url(x)" },
      ]),
    );

    expect(pieces).toHaveLength(2);
    expect(pieces[0]).toMatchObject({ position: [50, 0, -50], color: "#A1b2C3" });
    expect(pieces[0]?.material).toBe("plastic");
    expect(pieces[1]?.color).toBe("white");
  });

  test("accepts every new solid and caps repetition", () => {
    const tube = {
      solid: "tube",
      position: [0, 0, 0],
      size: [3],
      points: [
        [0, 0, 0],
        [9, 0, 0],
      ],
    };
    const pieces = parseSceneAnswer(
      answerWith([
        { ...BOX, size: [10, 10, 10, 2] },
        { ...BOX, solid: "capsule" },
        { ...BOX, solid: "torus", size: [20, 4, 180] },
        tube,
        { ...tube, solid: "curve" },
        {
          ...BOX,
          copies: [
            { kind: "grid", count: [900, 2, 0], step: [999, 0, 0] },
            { kind: "circle", count: [900], radius: 999, axis: "z" },
            { kind: "spiral" },
            { kind: "mirror", axis: "q" },
          ],
        },
      ]),
    );

    expect(pieces.map((piece) => piece.solid)).toEqual([
      "box",
      "capsule",
      "torus",
      "tube",
      "curve",
      "box",
    ]);
    expect(pieces[5]?.copies).toMatchObject([
      { kind: "grid", count: [24, 2, 1], step: [100, 0, 0] },
      { kind: "circle", count: [64], radius: 50 },
      { kind: "mirror", axis: "x" },
    ]);
  });

  test("caps the piece count", () => {
    const pieces = Array.from({ length: MAXIMUM_PIECE_COUNT + 5 }, () => BOX);

    expect(parseSceneAnswer(answerWith(pieces))).toHaveLength(MAXIMUM_PIECE_COUNT);
  });

  test("rejects an answer that is not a scene", () => {
    expect(() => parseSceneAnswer("const x = 1")).toThrow("malformed");
    expect(() => parseSceneAnswer(answerWith([]))).toThrow("no usable pieces");
  });
});

describe("scene prompt and format", () => {
  test("keeps both examples valid and complete", () => {
    for (const example of [MUG_EXAMPLE, CAR_EXAMPLE]) {
      expect(parseSceneAnswer(JSON.stringify(example))).toHaveLength(example.pieces.length);
    }
  });

  test("lists every property as required, as strict schemas need", () => {
    const nodes = listObjectNodes(SCENE_RESPONSE_SCHEMA);

    expect(nodes).toHaveLength(3);

    for (const { properties, required } of nodes) {
      expect(Object.keys(properties)).toEqual(required);
    }
  });

  test("quotes the name and mentions the picture only when there is one", () => {
    const prompt = buildScenePrompt({ name: 'a "chair"', hasImage: false });

    expect(prompt).toContain('"a \\"chair\\""');
    expect(prompt).not.toContain("The picture shows");
    expect(buildScenePrompt({ name: "a chair", hasImage: true })).toContain("The picture shows");
  });
});

describe("requestScene", () => {
  test("sends the picture without storage and returns the pieces", async () => {
    const bodies: string[] = [];

    const pieces = await requestScene({
      provider: "gemini",
      apiKey: "test-key",
      name: "a screwdriver",
      image: "cGljdHVyZQ==",
      fetch: async (_, options) => {
        bodies.push(String(options.body));

        return Response.json({
          candidates: [{ content: { parts: [{ text: answerWith([BOX]) }] } }],
        });
      },
    });

    expect(pieces[0]?.solid).toBe("box");
    expect(bodies[0]).toContain('"data":"cGljdHVyZQ=="');
    expect(bodies[0]).toContain('"store":false');
  });
});
