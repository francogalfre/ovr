import { describe, expect, test } from "bun:test";

import { describeOpenAIResponse, describeRuntimeFailure } from "@ovr/openai/services/failure";

function respond(status: number, code: string | null, type = "invalid_request_error"): Response {
  return Response.json({ error: { message: "", type, code, param: null }, status }, { status });
}

const CASES: ReadonlyArray<readonly [number, string | null, string]> = [
  [401, "invalid_api_key", "invalid_api_key"],
  [429, "credit_balance_exhausted", "no_credit"],
  [429, "project_spend_limit_exceeded", "no_credit"],
  [429, "organization_usage_limit_exceeded", "no_credit"],
  [429, "slow_down", "rate_limited"],
  [400, "invalid_model", "model_unavailable"],
  [404, "model_not_found", "model_unavailable"],
  [500, null, "status 500"],
];

describe("describeOpenAIResponse", () => {
  for (const [status, code, marker] of CASES) {
    test(`reads ${code} with status ${status} as ${marker}`, async () => {
      expect(await describeOpenAIResponse(respond(status, code))).toContain(marker);
    });
  }

  test("reads the broader insufficient_quota type as no credit", async () => {
    const response = respond(429, null, "insufficient_quota");

    expect(await describeOpenAIResponse(response)).toContain("no_credit");
  });

  test("falls back to the status when the body is not JSON", async () => {
    const response = new Response("nope", { status: 429 });

    expect(await describeOpenAIResponse(response)).toContain("rate_limited");
  });
});

describe("describeRuntimeFailure", () => {
  test("keeps the session on a harmless error", () => {
    expect(describeRuntimeFailure("immutable_field_update", "")).toBeNull();
  });

  test("does not read a schema complaint as missing model access", () => {
    expect(
      describeRuntimeFailure("responses_validation_failed", "property 'x' not found"),
    ).toContain("rejected_setup");
  });

  test("ends it when the backend setup is rejected", () => {
    expect(describeRuntimeFailure("responses_validation_failed", "bad field")).toContain(
      "rejected_setup",
    );
  });
});
