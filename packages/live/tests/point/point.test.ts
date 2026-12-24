import { describe, expect, test } from "bun:test";

import { MAXIMUM_IMAGE_BYTES } from "@ovr/contracts/point/limits";
import { GEMINI_POINTING_MODEL } from "@ovr/gemini/limits";
import { findPoints } from "@ovr/live/point/point";
import type { ModelAnswer, PointFetcher } from "@ovr/contracts/point/schema";
import {
  API_KEY,
  VALID_IMAGE,
  captureError,
  createFailingGateway,
  createFakeGateway,
} from "@tests/point/fakes";

describe("findPoints", () => {
  test("returns requested points with clamped coordinates and drops unknown labels", async () => {
    const answer: ModelAnswer = {
      found: [
        {
          label: "The short screw",
          point: [-20, 1200],
          box: [-10, 100, 1100, 1300],
          confidence: 1.5,
        },
        {
          label: "the right panel",
          point: [500, 500],
          box: [400, 400, 600, 600],
          confidence: 0.9,
        },
      ],
    };
    const gateway = createFakeGateway({ answerText: JSON.stringify(answer), status: 200 });

    const response = await findPoints({
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw", "the left panel"],
    });

    expect(response).toEqual({
      found: [
        {
          label: "the short screw",
          point: [0, 1000],
          box: [0, 100, 1000, 1000],
          confidence: 1,
        },
      ],
    });
  });

  test("sends the model key in the header and never in the URL", async () => {
    const gateway = createFakeGateway({
      answerText: JSON.stringify({ found: [] }),
      status: 200,
    });

    await findPoints({
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw"],
    });

    expect(gateway.capturedUrls).toHaveLength(1);
    expect(gateway.capturedUrls[0]).toContain(GEMINI_POINTING_MODEL);
    expect(gateway.capturedUrls[0]).not.toContain(API_KEY);
    expect(gateway.capturedHeaders[0]?.get("x-goog-api-key")).toBe(API_KEY);
  });

  test("calls the injected fetch with the browser global as its receiver", async () => {
    const gateway = createFakeGateway({
      answerText: JSON.stringify({ found: [] }),
      status: 200,
    });
    const receivers: unknown[] = [];
    const fetchWithReceiver: PointFetcher = function (this: typeof globalThis, url, options) {
      receivers.push(this);
      return gateway.fetch(url, options);
    };

    await findPoints({
      provider: "gemini",
      fetch: fetchWithReceiver,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw"],
    });

    expect(receivers).toEqual([globalThis]);
  });

  test("sends the image and a structured output request", async () => {
    const gateway = createFakeGateway({
      answerText: JSON.stringify({ found: [] }),
      status: 200,
    });

    await findPoints({
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw"],
    });

    const requestBody = JSON.parse(gateway.capturedBodies[0] ?? "{}");

    expect(requestBody.generationConfig.responseMimeType).toBe("application/json");
    expect(requestBody.generationConfig.responseJsonSchema.required).toEqual(["found"]);
    expect(requestBody.contents[0].parts[1].inlineData.data).toBe(VALID_IMAGE);
  });

  test("drops labels the model did not find", async () => {
    const answer: ModelAnswer = {
      found: [
        {
          label: "the short screw",
          point: [200, 300],
          confidence: 0.8,
        },
      ],
    };
    const gateway = createFakeGateway({ answerText: JSON.stringify(answer), status: 200 });

    const response = await findPoints({
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw", "the left panel"],
    });

    expect(response.found).toHaveLength(1);
    expect(response.found[0]?.label).toBe("the short screw");
  });

  test("keeps a label the model returns without its article and drops an ambiguous one", async () => {
    const answer: ModelAnswer = {
      found: [
        { label: "short screw", point: [250, 500], confidence: 0.9 },
        { label: "screw", point: [100, 200], confidence: 0.9 },
      ],
    };
    const gateway = createFakeGateway({ answerText: JSON.stringify(answer), status: 200 });

    const response = await findPoints({
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw", "short screw", "long screw"],
    });

    expect(response.found).toEqual([
      { label: "the short screw", point: [250, 500], confidence: 0.9 },
    ]);
  });

  test("gives the pointing request a timeout signal that is not aborted yet", async () => {
    const signals: Array<AbortSignal | undefined> = [];
    const fetchWithSignal: PointFetcher = async (_url, requestOptions) => {
      signals.push(requestOptions.signal ?? undefined);

      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"found":[]}' }] } }] }),
        { status: 200 },
      );
    };

    await findPoints({
      provider: "gemini",
      fetch: fetchWithSignal,
      apiKey: API_KEY,
      image: VALID_IMAGE,
      labels: ["the short screw"],
    });

    expect(signals).toHaveLength(1);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
    expect(signals[0]?.aborted).toBe(false);
  });

  test("rejects a malformed model answer", async () => {
    const gateway = createFakeGateway({ answerText: "not json", status: 200 });

    await expect(
      findPoints({
        provider: "gemini",
        fetch: gateway.fetch,
        apiKey: API_KEY,
        image: VALID_IMAGE,
        labels: ["the short screw"],
      }),
    ).rejects.toThrow("Pointing answer is malformed");
  });

  test("rejects an answer that does not match the schema", async () => {
    const gateway = createFakeGateway({
      answerText: JSON.stringify({ found: [{ label: "screw" }] }),
      status: 200,
    });

    await expect(
      findPoints({
        provider: "gemini",
        fetch: gateway.fetch,
        apiKey: API_KEY,
        image: VALID_IMAGE,
        labels: ["screw"],
      }),
    ).rejects.toThrow("Pointing answer is malformed");
  });

  test("rejects an image over 400 KB before calling the model", async () => {
    const gateway = createFakeGateway({
      answerText: JSON.stringify({ found: [] }),
      status: 200,
    });
    const oversizedImage = "A".repeat(600 * 1024);

    expect(oversizedImage.length * 0.75).toBeGreaterThan(MAXIMUM_IMAGE_BYTES);

    const error = await captureError(
      findPoints({
        provider: "gemini",
        fetch: gateway.fetch,
        apiKey: API_KEY,
        image: oversizedImage,
        labels: ["the short screw"],
      }),
    );

    expect(error.message).toContain("400 KB");
    expect(error.message).not.toContain(API_KEY);
    expect(gateway.capturedUrls).toHaveLength(0);
  });

  test("rejects more than eight labels", async () => {
    const gateway = createFakeGateway({
      answerText: JSON.stringify({ found: [] }),
      status: 200,
    });
    const labels = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

    await expect(
      findPoints({
        provider: "gemini",
        fetch: gateway.fetch,
        apiKey: API_KEY,
        image: VALID_IMAGE,
        labels,
      }),
    ).rejects.toThrow("at most 8 labels");
  });

  test("reports an HTTP failure without the API key", async () => {
    const gateway = createFakeGateway({ answerText: API_KEY, status: 401 });

    const error = await captureError(
      findPoints({
        provider: "gemini",
        fetch: gateway.fetch,
        apiKey: API_KEY,
        image: VALID_IMAGE,
        labels: ["the short screw"],
      }),
    );

    expect(error.message).toContain("status 401");
    expect(error.message).not.toContain(API_KEY);
  });

  test("reports a network failure without the API key", async () => {
    const failingFetch = createFailingGateway(new Error(`connection failed with ${API_KEY}`));

    const error = await captureError(
      findPoints({
        provider: "gemini",
        fetch: failingFetch,
        apiKey: API_KEY,
        image: VALID_IMAGE,
        labels: ["the short screw"],
      }),
    );

    expect(error.message).toBe("Gemini answer request failed (network)");
    expect(error.message).not.toContain(API_KEY);
  });
});
