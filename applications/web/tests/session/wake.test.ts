import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";

import { keepScreenAwake } from "@/session/wake";

import { createFakeCameraDocument } from "@tests/camera/media";

function createFakeWakeLock(isReleaseRejected: boolean = false) {
  const counts = { requested: 0, released: 0 };
  const sentinels: { released: boolean }[] = [];
  const wakeLock = {
    request: async () => {
      counts.requested += 1;
      const sentinel = {
        released: false,
        release: async () => {
          counts.released += 1;
          sentinel.released = true;

          if (isReleaseRejected) {
            throw new Error("already gone");
          }
        },
      };
      sentinels.push(sentinel);

      return sentinel;
    },
  };

  return { counts, wakeLock, sentinels };
}

describe("keepScreenAwake", () => {
  test("holds the screen, asks again when visible and releases on close", async () => {
    const { counts, wakeLock, sentinels } = createFakeWakeLock();
    const document = createFakeCameraDocument();

    const release = keepScreenAwake({ wakeLock, document, logger: NOOP_LOGGER });
    await Bun.sleep(0);
    for (const sentinel of sentinels) {
      sentinel.released = true;
    }

    document.setHidden(true);
    document.setHidden(false);
    await Bun.sleep(0);
    release();

    expect(counts).toEqual({ requested: 2, released: 1 });
    expect(document.listenerCount()).toBe(0);
  });

  test("releases a lock that arrives after the session closed", async () => {
    const { counts, wakeLock } = createFakeWakeLock();

    keepScreenAwake({ wakeLock, document: createFakeCameraDocument(), logger: NOOP_LOGGER })();
    await Bun.sleep(0);

    expect(counts).toEqual({ requested: 1, released: 1 });
  });

  test("does nothing where the browser has no wake lock", () => {
    const release = keepScreenAwake({
      wakeLock: undefined,
      document: createFakeCameraDocument(),
      logger: NOOP_LOGGER,
    });

    expect(release).not.toThrow();
  });

  test("never holds two locks, even with overlapping requests", async () => {
    const { counts, wakeLock } = createFakeWakeLock();
    const document = createFakeCameraDocument();

    const release = keepScreenAwake({ wakeLock, document, logger: NOOP_LOGGER });
    document.setHidden(false);
    await Bun.sleep(0);
    document.setHidden(false);
    release();

    expect(counts).toEqual({ requested: 1, released: 1 });
  });

  test("survives a release the browser rejects", async () => {
    const { counts, wakeLock } = createFakeWakeLock(true);

    const release = keepScreenAwake({
      wakeLock,
      document: createFakeCameraDocument(),
      logger: NOOP_LOGGER,
    });
    await Bun.sleep(0);
    release();
    await Bun.sleep(0);

    expect(counts.released).toBe(1);
  });
});
