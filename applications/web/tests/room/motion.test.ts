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

  test("propagates a rejected permission request and logs it", async () => {
    const { events, logger } = createRecordingLogger();
    const source = {
      prototype: {},
      requestPermission: () => Promise.reject(new Error("not a user gesture")),
    };

    await expect(requestMotionPermission([source], logger)).rejects.toThrow("not a user gesture");
    expect(events).toEqual(["room.motion.failed"]);
  });

  test("propagates a synchronous throw and logs it", async () => {
    const { events, logger } = createRecordingLogger();
    const source = {
      prototype: {},
      requestPermission: () => {
        throw new Error("permission unavailable");
      },
    };

    await expect(requestMotionPermission([source], logger)).rejects.toThrow(
      "permission unavailable",
    );
    expect(events).toEqual(["room.motion.failed"]);
  });
});
