import { describe, expect, test } from "bun:test";

import type { Provider } from "@ovr/contracts/provider/schema";
import { GEMINI_ANSWER_MODEL, GEMINI_DETAILED_ANSWER_MODEL } from "@ovr/gemini/limits";
import { requestSketch } from "@ovr/live/sketch/sketch";

const TEST_KEY = "test-key";

const GOOD_STROKE = { path: "M10 10 C20 0 40 0 50 10 Z", color: "green" };

const SKETCH_ANSWER = JSON.stringify({ drawings: [{ index: 0, strokes: [GOOD_STROKE] }] });

function buildEnvelope(provider: Provider, text: string): Response {
  if (provider === "openai") {
    return Response.json({
      output: [{ type: "message", content: [{ type: "output_text", text }] }],
    });
  }

  return Response.json({ candidates: [{ content: { parts: [{ text }] } }] });
}

function sketch(subjects: string[], answerText: string) {
  return requestSketch({
    provider: "gemini",
    apiKey: TEST_KEY,
    subjects,
    fetch: async () => buildEnvelope("gemini", answerText),
  });
}

describe("requestSketch", () => {
  test.each<Provider>(["gemini", "openai"])("returns strokes from %s", async (provider) => {
    const bodies: string[] = [];

    const answer = await requestSketch({
      provider,
      apiKey: TEST_KEY,
      subjects: ["half an onion"],
      fetch: async (_url, options) => {
        bodies.push(String(options.body));

        return buildEnvelope(provider, SKETCH_ANSWER);
      },
    });

    expect(answer.drawings).toEqual([[{ path: GOOD_STROKE.path, color: "green" }]]);
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain("half an onion");
    expect(bodies[0]).not.toContain(TEST_KEY);
  });

  test("drops only the bad strokes and drawings", async () => {
    const strokes = [
      GOOD_STROKE,
      { path: "L1 1", color: "white" },
      { path: 'M0 0"/><script>alert(1)</script>', color: "white" },
      { path: "M0 0 url(http://example.com)", color: "white" },
      { path: `M${"1 ".repeat(900)}`, color: "white" },
      { path: "M1\n1 L2 2", color: "teal" },
    ];

    const answer = await sketch(
      ["tomato", "onion"],
      JSON.stringify({ drawings: [{ index: 0, strokes }, { index: 1 }] }),
    );

    expect(answer.drawings).toEqual([
      [
        { path: GOOD_STROKE.path, color: "green" },
        { path: "M1 1 L2 2", color: "white" },
      ],
      [],
    ]);
  });

  test("tries the fast model once when the detailed one fails", async () => {
    const urls: string[] = [];

    const answer = await requestSketch({
      provider: "gemini",
      apiKey: TEST_KEY,
      subjects: ["a cat"],
      fetch: async (url) => {
        urls.push(url);

        return urls.length === 1
          ? new Response(null, { status: 429 })
          : buildEnvelope("gemini", SKETCH_ANSWER);
      },
    });

    expect(answer.drawings).toHaveLength(1);
    expect(urls[0]).toContain(GEMINI_DETAILED_ANSWER_MODEL);
    expect(urls[1]).toContain(`${GEMINI_ANSWER_MODEL}:`);
  });

  test("surfaces the last real error", async () => {
    let requestCount = 0;

    const request = requestSketch({
      provider: "gemini",
      apiKey: TEST_KEY,
      subjects: ["a cat"],
      fetch: async () => {
        requestCount += 1;

        return new Response(null, { status: requestCount === 1 ? 500 : 429 });
      },
    });

    await expect(request).rejects.toThrow("rate_limited");
    expect(requestCount).toBe(2);
  });

  test.each<[Provider, number]>([
    ["gemini", 401],
    ["openai", 401],
    ["openai", 429],
  ])("asks %s only once after status %d", async (provider, status) => {
    let requestCount = 0;

    const request = requestSketch({
      provider,
      apiKey: TEST_KEY,
      subjects: ["a cat"],
      fetch: async () => {
        requestCount += 1;

        return new Response(null, { status });
      },
    });

    await expect(request).rejects.toThrow();
    expect(requestCount).toBe(1);
  });

  test("starts the fast model when the detailed one is slow and keeps the first answer", async () => {
    const urls: string[] = [];

    const answer = await requestSketch({
      provider: "gemini",
      apiKey: TEST_KEY,
      subjects: ["a cat"],
      rescueDelayInMilliseconds: 5,
      fetch: async (url) => {
        urls.push(url);

        return url.includes(GEMINI_DETAILED_ANSWER_MODEL)
          ? new Promise<Response>(() => {})
          : buildEnvelope("gemini", SKETCH_ANSWER);
      },
    });

    expect(answer.drawings).toHaveLength(1);
    expect(urls).toHaveLength(2);
  });

  test("never starts the fast model after a rejected key", async () => {
    const urls: string[] = [];
    const attempt = requestSketch({
      provider: "gemini",
      apiKey: TEST_KEY,
      subjects: ["a cat"],
      rescueDelayInMilliseconds: 5,
      fetch: async (url) => {
        urls.push(url);

        return Response.json(
          { error: { status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID" }] } },
          { status: 400 },
        );
      },
    });

    await expect(attempt).rejects.toThrow("invalid_api_key");
    await Bun.sleep(20);
    expect(urls).toHaveLength(1);
  });

  test("asks openai again after an unreadable answer", async () => {
    let requestCount = 0;

    const answer = await requestSketch({
      provider: "openai",
      apiKey: TEST_KEY,
      subjects: ["a cat"],
      fetch: async () => {
        requestCount += 1;

        return buildEnvelope("openai", requestCount === 1 ? "not json" : SKETCH_ANSWER);
      },
    });

    expect(answer.drawings).toHaveLength(1);
    expect(requestCount).toBe(2);
  });

  test("rejects an answer with nothing to draw", async () => {
    const request = sketch(["a wrench"], JSON.stringify({ drawings: [] }));

    await expect(request).rejects.toThrow("Sketch answer has no drawable strokes");
  });
});
