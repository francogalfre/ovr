import { describe, expect, test } from "bun:test";

import { describeGeminiFailure } from "@ovr/gemini/services/failure";

const INVALID_KEY_BODY = {
  error: { code: 400, message: "secret text", details: [{ reason: "API_KEY_INVALID" }] },
};

describe("describeGeminiFailure", () => {
  test.each([[INVALID_KEY_BODY], [[INVALID_KEY_BODY]]])(
    "recognizes an invalid key answered with status 400",
    async (body) => {
      const message = await describeGeminiFailure(Response.json(body, { status: 400 }));

      expect(message).toBe("Gemini rejected the API key (invalid_api_key, status 400)");
    },
  );

  test("keeps other 400 answers generic and never repeats the body", async () => {
    const response = Response.json({ error: { message: "secret text" } }, { status: 400 });

    expect(await describeGeminiFailure(response)).toBe(
      "Gemini request failed (request_failed, status 400)",
    );
  });

  test("tells the daily quota apart from a short rate limit", async () => {
    const violation = { quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" };
    const body = {
      error: { code: 429, status: "RESOURCE_EXHAUSTED", details: [{ violations: [violation] }] },
    };

    expect(await describeGeminiFailure(Response.json(body, { status: 429 }))).toContain(
      "daily_quota",
    );
  });

  test("calls it a rate limit when a per minute quota ran out too", async () => {
    const violations = [
      { quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" },
      { quotaId: "GenerateRequestsPerMinutePerProjectPerModel-FreeTier" },
    ];
    const body = { error: { code: 429, details: [{ violations }] } };

    const message = await describeGeminiFailure(Response.json(body, { status: 429 }));

    expect(message).toBe("Gemini rate limit reached (rate_limited, status 429)");
  });

  test("describes a rate limit when the body is not JSON", async () => {
    expect(await describeGeminiFailure(new Response("busy", { status: 429 }))).toContain(
      "rate_limited",
    );
  });
});
