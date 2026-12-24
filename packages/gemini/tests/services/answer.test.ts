import { describe, expect, test } from "bun:test";

import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";

import type { AnswerFetcher, AnswerRequest } from "@ovr/contracts/answer/schema";
import type { JsonObject } from "@ovr/contracts/live/contract";
import { GEMINI_ANSWER_MODEL, GEMINI_POINTING_MODEL } from "@ovr/gemini/limits";
import { requestGeminiAnswer } from "@ovr/gemini/services/answer";

const API_KEY = "AIza-test-gemini-key";
const IMAGE = "AQID";
const PROMPT = "Point at the short screw";
const RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: { found: { type: "array", items: { type: "string" } } },
  required: ["found"],
};

function createEnvelope(answerText: string, status = 200): Response {
  return Response.json(
    { candidates: [{ content: { parts: [{ text: answerText }] } }] },
    { status, headers: { "Content-Type": "application/json" } },
  );
}

type FakeFetch = (url: string, options: RequestInit) => Promise<Response>;

function createFetch(response: FakeFetch) {
  const urls: string[] = [];
  const requests: RequestInit[] = [];
  const fetcher: AnswerFetcher = async (url, options) => {
    urls.push(url);
    requests.push(options);

    return response(url, options);
  };

  return { fetcher, urls, requests };
}

function createRequest(
  fetcher: AnswerFetcher,
  overrides: Partial<AnswerRequest> = {},
): AnswerRequest {
  return {
    quality: "fast",
    fetch: fetcher,
    apiKey: API_KEY,
    prompt: PROMPT,
    image: IMAGE,
    responseName: "point_answer",
    responseSchema: RESPONSE_SCHEMA,
    timeoutInMilliseconds: 1_000,
    ...overrides,
  };
}

async function captureError(promise: Promise<unknown>): Promise<Error> {
  let failure: Error | null = null;

  try {
    await promise;
  } catch (error) {
    if (error instanceof Error) {
      failure = error;
    }
  }

  if (failure === null) {
    throw new Error("Expected the answer request to reject");
  }

  return failure;
}

describe("requestGeminiAnswer", () => {
  test("uses the detailed model with low thinking", async () => {
    const { fetcher, urls, requests } = createFetch(async () => createEnvelope("{}"));

    await requestGeminiAnswer(createRequest(fetcher, { quality: "detailed" }));

    expect(urls[0]).toContain("gemini-helium:generateContent");
    expect(JSON.parse(String(requests[0]?.body)).generationConfig.thinkingConfig).toEqual({
      thinkingLevel: "low",
    });
  });

  test("asks Gemini not to keep the request", async () => {
    const { fetcher, requests } = createFetch(async () => createEnvelope("{}"));

    await requestGeminiAnswer(createRequest(fetcher, { quality: "fast" }));

    expect(JSON.parse(String(requests[0]?.body)).store).toBe(false);
  });

  test("tells a timeout apart from a network failure", async () => {
    const hanging = createFetch(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const offline = createFetch(async () => {
      throw new Error("offline");
    });

    await expect(
      requestGeminiAnswer(createRequest(hanging.fetcher, { timeoutInMilliseconds: 1 })),
    ).rejects.toThrow("(timeout)");
    await expect(requestGeminiAnswer(createRequest(offline.fetcher))).rejects.toThrow("(network)");
  });

  test("sends the image and structured output schema and returns the answer", async () => {
    const answer = JSON.stringify({ found: ["the short screw"] });
    const { fetcher, urls, requests } = createFetch(async () => createEnvelope(answer));

    const text = await requestGeminiAnswer(createRequest(fetcher));

    expect(text).toBe(answer);
    expect(urls[0]).toBe(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_ANSWER_MODEL}:generateContent`,
    );
    expect(urls[0]).not.toContain(API_KEY);
    expect(new Headers(requests[0]?.headers).get("x-goog-api-key")).toBe(API_KEY);
    const body = JSON.parse(String(requests[0]?.body));
    expect(body.contents[0].parts).toEqual([
      { text: PROMPT },
      { inlineData: { mimeType: "image/jpeg", data: IMAGE } },
    ]);
    expect(body.generationConfig).toEqual({
      responseMimeType: "application/json",
      responseJsonSchema: RESPONSE_SCHEMA,
    });
  });

  test("sends a text only request when the image is null", async () => {
    const { fetcher, requests } = createFetch(async () => createEnvelope('{"found":[]}'));

    await requestGeminiAnswer(createRequest(fetcher, { image: null }));

    const body = JSON.parse(String(requests[0]?.body));
    expect(body.contents[0].parts).toEqual([{ text: PROMPT }]);
    expect(JSON.stringify(body)).not.toContain("inlineData");
  });

  test("rejects a failed HTTP status without exposing the key or body", async () => {
    const { fetcher } = createFetch(async () => Response.json({ error: API_KEY }, { status: 401 }));

    const error = await captureError(requestGeminiAnswer(createRequest(fetcher)));

    expect(error.message).toContain("status 401");
    expect(error.message).not.toContain(API_KEY);
  });

  test("rejects a network failure without exposing the key", async () => {
    const { fetcher } = createFetch(async () => {
      throw new Error(`connection failed with ${API_KEY}`);
    });

    const error = await captureError(requestGeminiAnswer(createRequest(fetcher)));

    expect(error.message).toBe("Gemini answer request failed (network)");
    expect(error.message).not.toContain(API_KEY);
  });

  test("aborts the request when the timeout elapses", async () => {
    const { fetcher } = createFetch(
      (_url, options) =>
        new Promise<Response>((_resolve, reject) => {
          options.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );

    const error = await captureError(
      requestGeminiAnswer(createRequest(fetcher, { timeoutInMilliseconds: 1 })),
    );

    expect(error.message).toBe("Gemini answer request failed (timeout)");
    expect(error.message).not.toContain(API_KEY);
  });

  test("asks once more when the model is overloaded", async () => {
    let requestCount = 0;
    const overloaded = createFetch(async () => {
      requestCount += 1;

      return requestCount === 1 ? new Response(null, { status: 503 }) : createEnvelope("ready");
    });

    expect(await requestGeminiAnswer(createRequest(overloaded.fetcher))).toBe("ready");
    expect(overloaded.urls).toHaveLength(2);
  });

  test("rejects a malformed or empty envelope", async () => {
    const malformed = createFetch(async () => new Response("not json", { status: 200 }));
    const empty = createFetch(async () => createEnvelope("   "));

    await expect(requestGeminiAnswer(createRequest(malformed.fetcher))).rejects.toThrow(
      "malformed",
    );
    await expect(requestGeminiAnswer(createRequest(empty.fetcher))).rejects.toThrow("no answer");
  });

  test("logs the span without the key, prompt or image", async () => {
    const buffer = createRecordBuffer(50);
    const logger = createObservability({
      sinks: [buffer],
      isEnabled: true,
      context: { ...EMPTY_LOG_CONTEXT, traceId: "trace-1" },
    }).logger("point");
    const { fetcher } = createFetch(async () => {
      throw new Error(`connection failed with ${API_KEY}`);
    });

    await captureError(requestGeminiAnswer(createRequest(fetcher, { logger })));

    const records = buffer.getRecords();
    const serialized = JSON.stringify(records);

    expect(serialized).not.toContain(API_KEY);
    expect(serialized).not.toContain(PROMPT);
    expect(serialized).not.toContain(IMAGE);
    expect(
      records.find((record) => record.kind === "span" && record.name === "answer.fetch"),
    ).toMatchObject({ fields: { model: GEMINI_ANSWER_MODEL } });
  });
});

describe("requestGeminiAnswer for pointing", () => {
  test("uses the pointing model with minimal thinking", async () => {
    const { fetcher, urls, requests } = createFetch(async () => createEnvelope("{}"));

    await requestGeminiAnswer(createRequest(fetcher, { quality: "pointing" }));

    expect(urls[0]).toContain(GEMINI_POINTING_MODEL);
    expect(String(requests[0]?.body)).toContain('"thinkingLevel":"minimal"');
    expect(String(requests[0]?.body)).toContain('"store":false');
  });

  test("leaves a 503 to the second model instead of sending it again", async () => {
    const { fetcher, urls } = createFetch(async () => createEnvelope("{}", 503));

    await captureError(requestGeminiAnswer(createRequest(fetcher, { quality: "pointing" })));

    expect(urls).toHaveLength(1);
  });

  test("says it was superseded when the other model answered first", async () => {
    const controller = new AbortController();
    const { fetcher } = createFetch(async () => {
      controller.abort();

      throw new DOMException("Aborted", "AbortError");
    });
    const request = createRequest(fetcher, { quality: "pointing", signal: controller.signal });

    const failure = await captureError(requestGeminiAnswer(request));

    expect(failure.message).toBe("Gemini answer request failed (superseded)");
  });
});
