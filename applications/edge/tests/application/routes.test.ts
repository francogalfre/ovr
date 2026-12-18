import { describe, expect, test } from "bun:test";

import { edgeApplication } from "@/application/routes";

const TEST_BINDINGS = { ALLOWED_ORIGIN: "http://localhost:5173" };

describe("edge routes", () => {
  test("answers the health check", async () => {
    const response = await edgeApplication.request("/health", {}, TEST_BINDINGS);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", service: "ovr-edge" });
  });

  test("allows only the configured web origin", async () => {
    const response = await edgeApplication.request(
      "/health",
      { headers: { Origin: "http://localhost:5173" } },
      TEST_BINDINGS,
    );

    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5173");
  });

  test("rejects a misconfigured origin", async () => {
    const response = await edgeApplication.request("/health", {}, { ALLOWED_ORIGIN: "nowhere" });

    expect(response.status).toBe(500);
  });
});
