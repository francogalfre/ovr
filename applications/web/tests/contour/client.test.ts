import { describe, expect, test } from "bun:test";

import type { Coordinates } from "@ovr/contracts/point/schema";

import { createOutlineCutter } from "@/contour/client";
import type { OutlineTarget } from "@/contour/schema";
import { createFakeWorker } from "@tests/contour/worker";

const TARGET: OutlineTarget = { box: [100, 100, 500, 500], point: [300, 300] };

const OUTLINE: Coordinates[] = [
  [100, 100],
  [100, 500],
  [500, 500],
];

const DEADLINE_IN_MILLISECONDS = 30;

describe("createOutlineCutter", () => {
  test("starts one worker on the first outline and reuses it", async () => {
    const workers = [createFakeWorker([OUTLINE])];
    let startCount = 0;
    const cut = createOutlineCutter({
      createWorker: () => workers[startCount++] ?? createFakeWorker(null),
      deadlineInMilliseconds: DEADLINE_IN_MILLISECONDS,
    });

    expect(startCount).toBe(0);
    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);
    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);
    expect(startCount).toBe(1);
  });

  test("gives up on a late answer, ends that worker and starts a new one", async () => {
    const slow = createFakeWorker(null);
    const workers = [slow, createFakeWorker([OUTLINE])];
    const cut = createOutlineCutter({
      createWorker: () => workers.shift() ?? createFakeWorker(null),
      deadlineInMilliseconds: DEADLINE_IN_MILLISECONDS,
    });

    expect(await cut("image", [TARGET, TARGET])).toEqual([null, null]);
    expect(slow.isTerminated()).toBe(true);
    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);
  });

  test("answers with no outline when workers are not supported", async () => {
    const cut = createOutlineCutter({
      createWorker: () => {
        throw new Error("unsupported");
      },
      deadlineInMilliseconds: DEADLINE_IN_MILLISECONDS,
    });

    expect(await cut("image", [TARGET])).toEqual([null]);
  });

  test("answers with no outline when the worker fails", async () => {
    const worker = createFakeWorker(null);
    const cut = createOutlineCutter({
      createWorker: () => worker,
      deadlineInMilliseconds: 60_000,
    });
    const outlines = cut("image", [TARGET]);

    worker.fail();

    expect(await outlines).toEqual([null]);
  });
});
