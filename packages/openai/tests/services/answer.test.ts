import { describe, expect, test } from "bun:test";

import type { AnswerFetcher, AnswerRequest } from "@ovr/contracts/answer/schema";
import { OPENAI_RESPONSES_URL } from "@ovr/openai/limits";
import { requestOpenAIAnswer } from "@ovr/openai/services/answer";

const API_KEY = "sk-test-openai-key";
const ANSWER = JSON.stringify({ isDone: true });

function createRequest(body: string, status = 200) {
  const urls: string[] = [];
  const requests: RequestInit[] = [];
  const fakeFetch: AnswerFetcher = async (url, options) => {
    urls.push(url);
    requests.push(options);

    return new Response(body, { status });
  };
  const request: AnswerRequest = {
    fetch: fakeFetch,
    quality: "fast",
    apiKey: API_KEY,
    prompt: "Is the step done?",
    image: "AQID",
    responseName: "step_check",
    responseSchema: { type: "object" },
    timeoutInMilliseconds: 1_000,
  };

  return { request, urls, requests };
}

const ANSWER_BODY = JSON.stringify({ output: [{ content: [{ text: ANSWER }] }] });

describe("requestOpenAIAnswer", () => {
  test("posts a strict structured output request with the image", async () => {
    const { request, urls, requests } = createRequest(ANSWER_BODY);

    await expect(requestOpenAIAnswer(request)).resolves.toBe(ANSWER);

    expect(urls).toEqual([OPENAI_RESPONSES_URL]);
    expect(new Headers(requests[0]?.headers).get("authorization")).toBe(`Bearer ${API_KEY}`);
    expect(JSON.parse(String(requests[0]?.body))).toEqual({
      model: "gpt-6-luna",
      store: false,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: "Is the step done?" },
            { type: "input_image", image_url: "data:image/jpeg;base64,AQID" },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "step_check",
          strict: true,
          schema: { type: "object" },
        },
      },
    });
  });

  test("sends text only when there is no image", async () => {
    const { request, requests } = createRequest(ANSWER_BODY);

    await requestOpenAIAnswer({ ...request, image: null });

    expect(String(requests[0]?.body)).not.toContain("input_image");
  });

  test.each([
    [401, "invalid_api_key"],
    [403, "model_unavailable"],
    [404, "model_unavailable"],
    [429, "rate_limited"],
    [500, "status 500"],
  ])("maps status %i to %s without the key or the body", async (status, code) => {
    const { request } = createRequest(`raw ${API_KEY}`, status);
    const failure = await requestOpenAIAnswer(request).catch((error: Error) => error.message);

    expect(failure).toContain(code);
    expect(failure).not.toContain(API_KEY);
    expect(failure).not.toContain("raw");
  });

  test("rejects malformed and empty answers", async () => {
    await expect(requestOpenAIAnswer(createRequest("not json").request)).rejects.toThrow(
      "malformed",
    );
    await expect(requestOpenAIAnswer(createRequest('{"output":[]}').request)).rejects.toThrow(
      "no answer",
    );
  });
});
