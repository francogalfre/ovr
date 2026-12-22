import { describe, expect, test } from "bun:test";

import type { Provider } from "@ovr/contracts/provider/schema";
import { requestSketch } from "@ovr/live/sketch/sketch";

const TEST_KEY = "test-key";
const SKETCH_ANSWER = JSON.stringify({
  strokes: [
    {
      points: [
        [100, 100],
        [900, 900],
      ],
      isClosed: false,
      isSmooth: true,
    },
  ],
});

function buildEnvelope(provider: Provider, text: string): Response {
  if (provider === "openai") {
    return Response.json({
      output: [{ type: "message", content: [{ type: "output_text", text }] }],
    });
  }

  return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
}

describe("requestSketch", () => {
  test.each<Provider>(["gemini", "openai"])(
    "returns validated strokes from %s",
    async (provider) => {
      const bodies: string[] = [];

      const answer = await requestSketch({
        provider,
        apiKey: TEST_KEY,
        subject: "half an onion",
        fetch: async (_url, options) => {
          bodies.push(String(options.body));

          return buildEnvelope(provider, SKETCH_ANSWER);
        },
      });

      expect(answer.strokes).toHaveLength(1);
      expect(bodies[0]).toContain("half an onion");
      expect(bodies[0]).not.toContain(TEST_KEY);
    },
  );

  test.each<Provider>(["gemini", "openai"])(
    "rejects a malformed sketch from %s",
    async (provider) => {
      const request = requestSketch({
        provider,
        apiKey: TEST_KEY,
        subject: "a wrench",
        fetch: async () => buildEnvelope(provider, JSON.stringify({ strokes: [] })),
      });

      await expect(request).rejects.toThrow("Sketch answer is malformed");
    },
  );
});
