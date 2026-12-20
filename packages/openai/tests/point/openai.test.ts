import { describe, expect, test } from "bun:test";

import type { PointFetcher } from "@ovr/contracts/point/schema";
import { OPENAI_RESPONSES_URL } from "@ovr/openai/live/limits";
import { requestOpenAIAnswer } from "@ovr/openai/point/openai";
import { OPENAI_POINTING_MODEL_ID } from "@ovr/openai/point/model";

const API_KEY = "sk-test-openai-key";
const IMAGE = "AQID";

function createFetch(responseBody: string, status = 200) {
  const urls: string[] = [];
  const requests: RequestInit[] = [];
  const fetcher: PointFetcher = async (url, options) => {
    urls.push(url);
    requests.push(options);
    return new Response(responseBody, { status, headers: { "Content-Type": "application/json" } });
  };
  return { fetcher, urls, requests };
}

describe("requestOpenAIAnswer", () => {
  test("posts the image and JSON schema to the responses API with a bearer key", async () => {
    const answer = JSON.stringify({ found: [{ label: "the screw", point: [1, 2] }] });
    const { fetcher, urls, requests } = createFetch(
      JSON.stringify({ output: [{ content: [{ type: "output_text", text: answer }] }] }),
    );

    const text = await requestOpenAIAnswer({
      fetch: fetcher,
      apiKey: API_KEY,
      model: OPENAI_POINTING_MODEL_ID,
      image: IMAGE,
      prompt: "Point at the screw",
      labels: ["the screw"],
    });

    expect(text).toBe(answer);
    expect(urls).toEqual([OPENAI_RESPONSES_URL]);
    expect(new Headers(requests[0]?.headers).get("authorization")).toBe(`Bearer ${API_KEY}`);
    expect(urls[0]).not.toContain(API_KEY);
    const body = JSON.parse(String(requests[0]?.body));
    expect(body.model).toBe(OPENAI_POINTING_MODEL_ID);
    expect(body.text.format.name).toBe("point_answer");
    expect(body.text.format.schema.required).toEqual(["found"]);
    expect(body.input[0].content[1].image_url).toBe(`data:image/jpeg;base64,${IMAGE}`);
  });

  test("rejects a failed status and does not include the key", async () => {
    const { fetcher } = createFetch("nope", 401);
    let failure: Error | null = null;
    try {
      await requestOpenAIAnswer({
        fetch: fetcher,
        apiKey: API_KEY,
        model: OPENAI_POINTING_MODEL_ID,
        image: IMAGE,
        prompt: "Point at the screw",
      });
    } catch (caught) {
      if (caught instanceof Error) {
        failure = caught;
      }
    }
    if (failure === null) {
      throw new Error("Expected requestOpenAIAnswer to reject");
    }
    expect(failure.message).toContain("401");
    expect(failure.message).not.toContain(API_KEY);
  });
  test("rejects malformed and empty answers", async () => {
    const malformed = createFetch("not json");
    await expect(
      requestOpenAIAnswer({
        fetch: malformed.fetcher,
        apiKey: API_KEY,
        model: OPENAI_POINTING_MODEL_ID,
        image: IMAGE,
        prompt: "Point at the screw",
      }),
    ).rejects.toThrow("malformed");

    const empty = createFetch(JSON.stringify({ output: [] }));
    await expect(
      requestOpenAIAnswer({
        fetch: empty.fetcher,
        apiKey: API_KEY,
        model: OPENAI_POINTING_MODEL_ID,
        image: IMAGE,
        prompt: "Point at the screw",
      }),
    ).rejects.toThrow("no answer");
  });
});
