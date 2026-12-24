import { describe, expect, test } from "bun:test";

import { classifyFailureMessage } from "@ovr/copilot/session/failure";
import { selectSessionMessages } from "@ovr/copilot/session/messages";
import type { SessionFailure } from "@ovr/copilot/session/schema";

const CASES: readonly [string, SessionFailure][] = [
  ["OpenAI Live setup failed (401)", "invalidKey"],
  ["API key not valid. Please pass a valid API key.", "invalidKey"],
  ["Incorrect API key provided", "invalidKey"],
  ["Gemini Live setup failed (403)", "noModelAccess"],
  ["OpenAI rejected the API key (invalid_api_key, status 401)", "invalidKey"],
  ["This OpenAI key has no access to the model (model_unavailable, status 404)", "noModelAccess"],
  ["OpenAI rate limit reached or no credit left (rate_limited, status 429)", "limit"],
  ["The model gpt-live does not exist or you do not have access: model_not_found", "noModelAccess"],
  ["Gemini Live setup failed (429)", "limit"],
  ["insufficient_quota", "noCredit"],
  ["OpenAI has no credit left for this key (no_credit, status 429)", "noCredit"],
  ["Gemini daily quota used up (daily_quota, rate_limited, status 429)", "dailyQuota"],
  ["Quota exceeded (too_many_requests)", "limit"],
  ["Quota exceeded: GenerateRequestsPerDayPerProject", "dailyQuota"],
  ["Quota exceeded: RequestsPerMinute\nand RequestsPerDay", "limit"],
  ["OpenAI Live did not answer (unreachable)", "unreachable"],
  ["OpenAI Live session reached its time limit (session_expired)", "expired"],
  ["OpenAI rejected the drawing setup (rejected_setup)", "rejectedSetup"],
  ["OpenAI Live could not start (invalid_model)", "noModelAccess"],
  ["Gemini Live event channel closed", "generic"],
];

describe("classifyFailureMessage", () => {
  for (const [message, failure] of CASES) {
    test(`classifies "${message}" as ${failure}`, () => {
      expect(classifyFailureMessage(message)).toBe(failure);
    });
  }

  test("has an action for every failure in both languages", () => {
    const spanish = selectSessionMessages("es").failures;
    const english = selectSessionMessages("en").failures;

    expect(Object.keys(spanish)).toEqual(Object.keys(english));
    expect(english.invalidKey).toContain("paste a new one");
    expect(spanish.limit).toContain("plan");
  });
});
