import { describe, expect, test } from "bun:test";

import { createOutlineCutter } from "@/contour/client";
import type { OutlineTarget } from "@/contour/schema";
import { answerEveryTarget, createFakeWorker, OUTLINE } from "@tests/contour/worker";
import type { FakeWorker } from "@tests/contour/worker";

const TARGET: OutlineTarget = { box: [100, 100, 500, 500], point: [300, 300] };

const DEADLINE_IN_MILLISECONDS = 30;

function createCutter(workers: FakeWorker[], deadlineInMilliseconds = DEADLINE_IN_MILLISECONDS) {
  const started: FakeWorker[] = [];
  const cutter = createOutlineCutter({
    createWorker: () => {
      const worker = workers.shift() ?? createFakeWorker();

      started.push(worker);

      return worker;
    },
    deadlineInMilliseconds,
  });

  return { ...cutter, started };
}

describe("createOutlineCutter", () => {
  test("starts one worker on the first outline and reuses it", async () => {
    const { cut, started } = createCutter([createFakeWorker(answerEveryTarget)]);

    expect(started).toHaveLength(0);
    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);
    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);
    expect(started).toHaveLength(1);
  });

  test("keeps the finished outlines and boxes only the late one", async () => {
    const stuckOnSecond = createFakeWorker(({ id }) => [{ kind: "outline", id, outline: OUTLINE }]);
    const { cut } = createCutter([stuckOnSecond, createFakeWorker(answerEveryTarget)]);

    expect(await cut("image", [TARGET, TARGET, TARGET])).toEqual([OUTLINE, null, OUTLINE]);
    expect(stuckOnSecond.isTerminated()).toBe(true);
  });

  test("does not fail a call that was waiting behind a late one", async () => {
    const { cut, started } = createCutter([
      createFakeWorker(),
      createFakeWorker(answerEveryTarget),
    ]);
    const late = cut("first", [TARGET]);
    const waiting = cut("second", [TARGET]);

    expect(started[0]?.commands).toHaveLength(1);
    expect(await late).toEqual([null]);
    expect(await waiting).toEqual([OUTLINE]);
  });

  test("answers at once when the worker says a cut failed", async () => {
    const worker = createFakeWorker(({ id }) => [{ kind: "failed", id }]);
    const { cut } = createCutter([worker], 60_000);

    expect(await cut("image", [TARGET, TARGET])).toEqual([null, null]);
    expect(worker.isTerminated()).toBe(false);
  });

  test("never starts again in a browser that cannot cut", async () => {
    const { cut, started } = createCutter(
      [createFakeWorker(() => [{ kind: "unsupported" }])],
      60_000,
    );

    expect(await cut("image", [TARGET])).toEqual([null]);
    expect(await cut("image", [TARGET])).toEqual([null]);
    expect(started).toHaveLength(1);
  });

  test("answers with no outline when workers cannot be created", async () => {
    const { cut } = createOutlineCutter({
      createWorker: () => {
        throw new Error("unsupported");
      },
      deadlineInMilliseconds: DEADLINE_IN_MILLISECONDS,
    });

    expect(await cut("image", [TARGET])).toEqual([null]);
  });

  test("answers with no outline when the worker fails", async () => {
    const worker = createFakeWorker();
    const { cut } = createCutter([worker], 60_000);
    const outlines = cut("image", [TARGET]);

    worker.fail();

    expect(await outlines).toEqual([null]);
  });

  test("ends the worker when stopped and starts a new one on the next outline", async () => {
    const first = createFakeWorker();
    const { cut, stop } = createCutter([first, createFakeWorker(answerEveryTarget)], 60_000);
    const pending = cut("image", [TARGET]);

    stop();

    expect(await pending).toEqual([null]);
    expect(first.isTerminated()).toBe(true);
    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);
  });
});
