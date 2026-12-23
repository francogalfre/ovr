import { describe, expect, test } from "bun:test";

import { requestMotionPermission } from "@/room/motion";

describe("requestMotionPermission", () => {
  test("is granted where the browser never asks", async () => {
    expect(await requestMotionPermission([{ prototype: {} }])).toBe(true);
  });

  test("is refused when one sensor is denied", async () => {
    const sources = [
      { prototype: {}, requestPermission: async () => "granted" },
      { prototype: {}, requestPermission: async () => "denied" },
    ];

    expect(await requestMotionPermission(sources)).toBe(false);
  });

  test("is refused when the request is not allowed", async () => {
    const source = {
      prototype: {},
      requestPermission: () => Promise.reject(new Error("not a user gesture")),
    };

    expect(await requestMotionPermission([source])).toBe(false);
  });
});
