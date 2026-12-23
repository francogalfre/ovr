import { describe, expect, test } from "bun:test";

import { requestMotionPermission } from "@/room/motion";

import { createRecordingLogger } from "@tests/room/fakes";

describe("requestMotionPermission", () => {
  test("is granted where the browser never asks", async () => {
    const { logger } = createRecordingLogger();

    expect(await requestMotionPermission([{ prototype: {} }], logger)).toBe(true);
  });

  test("is refused when one sensor is denied", async () => {
    const { logger } = createRecordingLogger();
    const sources = [
      { prototype: {}, requestPermission: async () => "granted" },
      { prototype: {}, requestPermission: async () => "denied" },
    ];

    expect(await requestMotionPermission(sources, logger)).toBe(false);
  });

  test("is refused when the request is rejected", async () => {
    const { logger } = createRecordingLogger();
    const source = {
      prototype: {},
      requestPermission: () => Promise.reject(new Error("not a user gesture")),
    };

    expect(await requestMotionPermission([source], logger)).toBe(false);
  });

  test("turns a synchronous throw into a refused request and logs it", async () => {
    const { events, logger } = createRecordingLogger();
    const source = {
      prototype: {},
      requestPermission: () => {
        throw new Error("permission unavailable");
      },
    };

    expect(await requestMotionPermission([source], logger)).toBe(false);
    expect(events).toEqual(["room.motion.failed"]);
  });
});
