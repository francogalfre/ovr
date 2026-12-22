import { describe, expect, test } from "bun:test";

import { MAXIMUM_PIECE_COUNT } from "@ovr/contracts/object/scene";
import { parseSceneAnswer } from "@ovr/live/object/answer";
import { requestScene } from "@ovr/live/object/object";

const BOX = { solid: "box", position: [0, 0, 0], size: [10, 10, 10], color: "gray" };

describe("parseSceneAnswer", () => {
  test("drops pieces it cannot build and clamps the rest", () => {
    const answer = parseSceneAnswer(
      JSON.stringify({
        objects: [
          {
            index: 0,
            pieces: [
              { ...BOX, position: [900, 0, -900] },
              { ...BOX, solid: "torus" },
              { ...BOX, solid: "extrude", path: "M0 0 <script>", depth: 4 },
              { ...BOX, solid: "lathe", points: [[1, 2]] },
            ],
          },
        ],
      }),
      1,
    );

    expect(answer.objects[0]).toHaveLength(1);
    expect(answer.objects[0]?.[0]?.position).toEqual([50, 0, -50]);
  });

  test("caps the piece count", () => {
    const pieces = Array.from({ length: MAXIMUM_PIECE_COUNT + 5 }, () => BOX);
    const answer = parseSceneAnswer(JSON.stringify({ objects: [{ pieces }] }), 1);

    expect(answer.objects[0]).toHaveLength(MAXIMUM_PIECE_COUNT);
  });

  test("rejects an answer that is not a scene", () => {
    expect(() => parseSceneAnswer("const x = 1", 1)).toThrow("malformed");
    expect(() => parseSceneAnswer(JSON.stringify({ objects: [] }), 1)).toThrow("no usable pieces");
  });
});

describe("requestScene", () => {
  test("asks the answer model for one object per name", async () => {
    const text = JSON.stringify({ objects: [{ index: 0, pieces: [BOX] }] });

    const answer = await requestScene({
      provider: "gemini",
      apiKey: "test-key",
      names: ["a screwdriver"],
      fetch: async () => Response.json({ candidates: [{ content: { parts: [{ text }] } }] }),
    });

    expect(answer.objects[0]?.[0]?.solid).toBe("box");
  });
});
