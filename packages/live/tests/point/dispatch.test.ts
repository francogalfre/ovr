import { describe, expect, test } from "bun:test";

import type { PointFetcher } from "@ovr/contracts/point/schema";
import { POINT_RESPONSE_SCHEMA } from "@ovr/live/point/format";
import { findPoints } from "@ovr/live/point/point";
import { VALID_IMAGE } from "@tests/point/fakes";

describe("findPoints dispatch", () => {
  test("dispatches openai pointing to the responses API with bearer auth", async () => {
    const urls: string[] = [];
    const headers: Headers[] = [];
    const bodies: unknown[] = [];
    const fetcher: PointFetcher = async (url, init) => {
      urls.push(url);
      headers.push(new Headers(init.headers));
      bodies.push(JSON.parse(String(init.body)));
      return Response.json({
        output: [
          {
            content: [
              {
                type: "output_text",
                text: JSON.stringify({
                  found: [{ label: "the short screw", point: [250, 500], confidence: 0.9 }],
                }),
              },
            ],
          },
        ],
      });
    };

    const response = await findPoints({
      provider: "openai",
      fetch: fetcher,
      apiKey: "sk-test-openai",
      image: VALID_IMAGE,
      labels: ["the short screw"],
    });

    expect(urls).toEqual(["https://api.openai.com/v1/responses"]);
    expect(headers[0]?.get("authorization")).toBe("Bearer sk-test-openai");
    expect(bodies[0]).toMatchObject({
      model: "gpt-6-luna",
      text: { format: { name: "point_answer", strict: true, schema: POINT_RESPONSE_SCHEMA } },
    });
    expect(response).toEqual({
      found: [{ label: "the short screw", point: [250, 500], confidence: 0.9 }],
    });
  });
});
