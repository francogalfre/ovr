import { describe, expect, test } from "bun:test";

import { isDebugRequested } from "@ovr/copilot/debug/query";

describe("isDebugRequested", () => {
  test("enables local debugging only for debug=1", () => {
    expect(isDebugRequested("?debug=1")).toBe(true);
    expect(isDebugRequested("?language=es&debug=1")).toBe(true);
    expect(isDebugRequested("debug=1")).toBe(true);
  });

  test("stays disabled for missing or other debug values", () => {
    expect(isDebugRequested("")).toBe(false);
    expect(isDebugRequested("?debug=0")).toBe(false);
    expect(isDebugRequested("?debug=true")).toBe(false);
    expect(isDebugRequested("?debug")).toBe(false);
  });
});
