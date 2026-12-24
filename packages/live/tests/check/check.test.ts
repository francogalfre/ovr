import { describe, expect, test } from "bun:test";

import { GEMINI_POINTING_MODEL } from "@ovr/gemini/limits";

import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import { requestStepCheck } from "@ovr/live/check/check";
import type { StepCheckRequest } from "@ovr/live/check/schema";

const ERRORS = [{ id: "loose", looksLike: "screw sticking out", say: "Tighten the screw" }];

const ANSWER = {
  decision: "pass",
  confidence: 0.9,
  errorId: "",
  explanation: "The screw is flush.",
  label: "",
  point: [],
  box: [],
};

const FAILURE = {
  ...ANSWER,
  decision: "fail",
  errorId: "loose",
  explanation: "The screw sticks out.",
  label: "loose screw",
  point: [500, 500],
  box: [400, 400, 600, 600],
};

function wrapAnswer(provider: Provider, text: string): string {
  return JSON.stringify(
    provider === "gemini"
      ? { candidates: [{ content: { parts: [{ text }] } }] }
      : { output: [{ content: [{ text }] }] },
  );
}

function answering(provider: Provider, text: string, bodies: string[] = []): AnswerFetcher {
  return async (_url, options) => {
    bodies.push(String(options.body));

    return new Response(wrapAnswer(provider, text), { status: 200 });
  };
}

function createRequest(provider: Provider, fetch: AnswerFetcher): StepCheckRequest {
  return {
    provider,
    apiKey: "secret-check-key",
    image: "AAAA",
    say: "Tighten the screw",
    success: "The screw is flush",
    errors: ERRORS,
    fetch,
  };
}

function checkAnswer(provider: Provider, answer: string) {
  return requestStepCheck(createRequest(provider, answering(provider, answer)));
}

for (const provider of ["gemini", "openai"] as const) {
  describe(`requestStepCheck with ${provider}`, () => {
    test("passes with one request that is not stored", async () => {
      const bodies: string[] = [];
      const fetch = answering(provider, JSON.stringify(ANSWER), bodies);

      const check = await requestStepCheck(createRequest(provider, fetch));

      expect(check).toEqual({ decision: "pass", explanation: "The screw is flush." });
      expect(bodies).toHaveLength(1);
      expect(bodies[0]).toContain('"store":false');
      expect(bodies[0]).toContain("The screw is flush");
      expect(bodies[0]).toContain("screw sticking out");
    });

    test("fails with a known error and the box of the problem", async () => {
      const check = await checkAnswer(provider, JSON.stringify(FAILURE));

      expect(check).toEqual({
        decision: "fail",
        explanation: "The screw sticks out.",
        label: "loose screw",
        errorId: "loose",
        region: { kind: "box", box: [400, 400, 600, 600] },
      });
    });

    test("drops an unknown error id and falls back to the point", async () => {
      const answer = { ...FAILURE, errorId: "invented", box: [] };

      const check = await checkAnswer(provider, JSON.stringify(answer));

      expect(check).toMatchObject({
        decision: "fail",
        errorId: null,
        region: { kind: "point", point: [500, 500] },
      });
    });

    test("is uncertain when the model is unsure or not confident", async () => {
      const unsure = await checkAnswer(
        provider,
        JSON.stringify({ ...ANSWER, decision: "uncertain" }),
      );
      const weakPass = await checkAnswer(provider, JSON.stringify({ ...ANSWER, confidence: 0.5 }));
      const weakFail = await checkAnswer(provider, JSON.stringify({ ...FAILURE, confidence: 0.5 }));

      expect(unsure.decision).toBe("uncertain");
      expect(weakPass).toMatchObject({ decision: "uncertain", reason: expect.any(String) });
      expect(weakFail.decision).toBe("uncertain");
    });

    test.each([
      "not json",
      JSON.stringify({ ...ANSWER, decision: "maybe" }),
      JSON.stringify({ ...ANSWER, confidence: 9 }),
    ])("is uncertain for the unreadable answer %p", async (answer) => {
      const check = await checkAnswer(provider, answer);

      expect(check).toEqual({
        decision: "uncertain",
        explanation: "",
        reason: "the answer could not be read",
      });
    });

    test("is uncertain when the network fails", async () => {
      const check = await requestStepCheck(
        createRequest(provider, async () => {
          throw new Error("offline");
        }),
      );

      expect(check).toMatchObject({ decision: "uncertain", reason: "the network failed" });
    });

    test("is uncertain when the answer takes too long", async () => {
      const request = createRequest(provider, () => new Promise(() => {}));

      const check = await requestStepCheck({ ...request, timeoutInMilliseconds: 5 });

      expect(check).toMatchObject({ decision: "uncertain", reason: "the check took too long" });
    });
  });
}

describe("requestStepCheck pointing models", () => {
  test("asks the Gemini pointing model first", async () => {
    const urls: string[] = [];
    const answer = answering("gemini", "{}");
    const fetch: AnswerFetcher = async (url, options) => {
      urls.push(url);

      return answer(url, options);
    };

    await requestStepCheck(createRequest("gemini", fetch));

    expect(urls[0]).toContain(GEMINI_POINTING_MODEL);
  });
});
