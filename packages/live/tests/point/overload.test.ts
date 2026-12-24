import { describe, expect, test } from "bun:test";

import { findPoints } from "@ovr/live/point/point";
import { API_KEY, VALID_IMAGE, createFakeGateway } from "@tests/point/fakes";

describe("findPoints against an overloaded model", () => {
  test("never sends more than two requests for one call", async () => {
    const gateway = createFakeGateway({ answerText: "", status: 503 });
    const request = { provider: "gemini", apiKey: API_KEY, image: VALID_IMAGE } as const;

    await expect(
      findPoints({ ...request, fetch: gateway.fetch, labels: ["the short screw"] }),
    ).rejects.toThrow("503");
    expect(gateway.capturedUrls).toHaveLength(2);
  });

  test("sends one request after a rate limit", async () => {
    const gateway = createFakeGateway({ answerText: "", status: 429 });
    const request = { provider: "gemini", apiKey: API_KEY, image: VALID_IMAGE } as const;

    await expect(
      findPoints({ ...request, fetch: gateway.fetch, labels: ["the short screw"] }),
    ).rejects.toThrow("rate_limited");
    expect(gateway.capturedUrls).toHaveLength(1);
  });
});
