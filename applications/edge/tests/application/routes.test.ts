import { describe, expect, test } from "bun:test";

import { edgeApplication } from "@/application/routes";

describe("edge routes", () => {
  test("answers the health check under api", async () => {
    const response = await edgeApplication.request("/api/health");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", service: "ovr-edge" });
  });

  test("does not answer outside api", async () => {
    const response = await edgeApplication.request("/health");

    expect(response.status).toBe(404);
  });
});
