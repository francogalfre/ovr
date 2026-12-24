import { describe, expect, test } from "bun:test";

import { createOutlineCutter } from "@ovr/vision/contour/client";
import type { OutlineTarget } from "@ovr/vision/contour/schema";

import { answerEveryTarget, createFakeWorker, OUTLINE } from "@ovr/vision/tests/contour/worker";
import type { FakeWorker } from "@ovr/vision/tests/contour/worker";

const TARGET: OutlineTarget = { box: [100, 100, 500, 500], point: [300, 300] };

const SEEDED: OutlineTarget = {
  ...TARGET,
  seed: [
    [100, 100],
    [100, 500],
    [500, 500],
  ],
};

const DEADLINE_IN_MILLISECONDS = 30;

function createCutter(
  workers: FakeWorker[],
  deadlineInMilliseconds = DEADLINE_IN_MILLISECONDS,
  correctionDeadlineInMilliseconds = deadlineInMilliseconds,
) {
  const started: FakeWorker[] = [];
  const cutter = createOutlineCutter({
    createWorker: () => {
      const worker = workers.shift() ?? createFakeWorker();

      started.push(worker);

      return worker;
    },
    deadlineInMilliseconds,
    correctionDeadlineInMilliseconds,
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
      correctionDeadlineInMilliseconds: DEADLINE_IN_MILLISECONDS,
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

describe("correction cuts", () => {
  test("lets a correction outlive the first cut deadline without killing its worker", async () => {
    const worker = createFakeWorker(({ id, kind }) =>
      kind === "outline" ? [{ kind: "outline", id, outline: OUTLINE }] : [],
    );
    const { cut, correct } = createCutter([worker], 20, 200);

    expect(await cut("image", [TARGET])).toEqual([OUTLINE]);

    const pending = correct("frame", SEEDED);

    await Bun.sleep(40);

    expect(worker.isTerminated()).toBe(false);

    worker.send({ kind: "outline", id: 1, outline: OUTLINE });

    expect(await pending).toEqual({ kind: "outline", outline: OUTLINE });
    expect(worker.isTerminated()).toBe(false);
    expect(worker.commands[1]).toMatchObject({ kind: "correction", useModel: true });
  });

  test("turns the model and corrections off after a late first cut", async () => {
    const lateWorker = createFakeWorker();
    const nextWorker = createFakeWorker(answerEveryTarget);
    const { cut, correct, isCorrectionAvailable } = createCutter([lateWorker, nextWorker], 15, 200);

    expect(await cut("first", [TARGET])).toEqual([null]);
    expect(lateWorker.isTerminated()).toBe(true);
    expect(isCorrectionAvailable()).toBe(false);
    expect(await correct("frame", SEEDED)).toEqual({ kind: "stopped" });
    expect(await cut("second", [TARGET])).toEqual([OUTLINE]);
    expect(nextWorker.commands[0]).toMatchObject({ kind: "outline", useModel: false });
  });

  test("keeps the model off in a new worker after the worker reports it dropped", async () => {
    const first = createFakeWorker(answerEveryTarget);
    const second = createFakeWorker(answerEveryTarget);
    const third = createFakeWorker(answerEveryTarget);
    const { cut, correct, isCorrectionAvailable, stop } = createCutter([first, second, third], 200);

    expect(await cut("first", [TARGET])).toEqual([OUTLINE]);

    first.send({ kind: "model", state: "stopped" });

    expect(isCorrectionAvailable()).toBe(false);
    expect(await correct("frame", SEEDED)).toEqual({ kind: "stopped" });

    first.fail();

    expect(await cut("second", [TARGET])).toEqual([OUTLINE]);
    expect(second.commands[0]).toMatchObject({ kind: "outline", useModel: false });

    stop();

    expect(await cut("third", [TARGET])).toEqual([OUTLINE]);
    expect(third.commands[0]).toMatchObject({ useModel: true });
  });

  test("runs a new outline before a correction that has not started", async () => {
    const worker = createFakeWorker(({ id }) => (id === 0 ? [] : []));
    const { cut, correct } = createCutter([worker], 200);

    const first = cut("first", [TARGET]);
    const correction = correct("corr", SEEDED);
    const next = cut("next", [TARGET]);

    worker.send({ kind: "outline", id: 0, outline: OUTLINE });
    expect(await first).toEqual([OUTLINE]);
    expect(worker.commands[1]).toMatchObject({ kind: "outline", image: "next" });

    worker.send({ kind: "outline", id: 2, outline: OUTLINE });
    expect(await next).toEqual([OUTLINE]);
    expect(worker.commands[2]).toMatchObject({ kind: "correction", image: "corr" });

    worker.send({ kind: "outline", id: 1, outline: OUTLINE });
    expect(await correction).toEqual({ kind: "outline", outline: OUTLINE });
  });
});
