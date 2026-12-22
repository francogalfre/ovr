import { describe, expect, test } from "bun:test";

import { scanScene } from "@ovr/live/point/point";
import type { ModelAnswer } from "@ovr/contracts/point/schema";
import { API_KEY, VALID_IMAGE, createFakeGateway } from "@tests/point/fakes";

describe("scanScene", () => {
  test("lists every visible object with its point and box", async () => {
    const answer: ModelAnswer = {
      found: [
        {
          label: "short screw",
          point: [250, 500],
          box: [200, 450, 300, 550],
          confidence: 0.9,
        },
        {
          label: "allen key",
          point: [600, 300],
          box: [550, 200, 650, 400],
          confidence: 0.7,
        },
      ],
    };
    const gateway = createFakeGateway({ answerText: JSON.stringify(answer), status: 200 });

    const response = await scanScene({
      provider: "gemini",
      fetch: gateway.fetch,
      apiKey: API_KEY,
      image: VALID_IMAGE,
    });

    expect(response.found).toEqual(answer.found);
    expect(gateway.capturedBodies[0]).toContain("every visible object");
  });
});
