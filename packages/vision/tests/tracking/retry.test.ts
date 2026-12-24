import { describe, expect, test } from "bun:test";

import {
  createFigureDrawing,
  createLabelDrawing,
  createRingDrawing,
} from "@ovr/drawing/tests/overlay/fakes";

import {
  MAXIMUM_POINT_RETRY_COUNT,
  POINT_RETRY_DELAY_IN_MILLISECONDS,
  POINT_RETRY_INTERVAL_IN_MILLISECONDS,
} from "@ovr/vision/tracking/limits";
import { createPointRetry } from "@ovr/vision/tracking/retry";

function createRetryHarness() {
  const requestedIds: string[] = [];
  const releases: Array<() => void> = [];
  const clock = { nowInMilliseconds: 0 };
  const retry = createPointRetry({
    requestPoint: (drawing) => {
      requestedIds.push(drawing.id);

      return new Promise<void>((resolve) => releases.push(resolve));
    },
    nowInMilliseconds: () => clock.nowInMilliseconds,
  });

  async function finishRequest(): Promise<void> {
    releases.shift()?.();
    await Promise.resolve();
  }

  return { retry, requestedIds, clock, finishRequest };
}

describe("createPointRetry", () => {
  test("waits before the first request and throttles the next ones", async () => {
    const { retry, requestedIds, clock, finishRequest } = createRetryHarness();
    const ring = createRingDrawing();

    retry.considerLostDrawing(ring);
    expect(requestedIds).toEqual([]);

    clock.nowInMilliseconds = POINT_RETRY_DELAY_IN_MILLISECONDS;
    retry.considerLostDrawing(ring);
    await finishRequest();

    clock.nowInMilliseconds += POINT_RETRY_INTERVAL_IN_MILLISECONDS - 1;
    retry.considerLostDrawing(ring);
    expect(requestedIds).toHaveLength(1);

    clock.nowInMilliseconds += 1;
    retry.considerLostDrawing(ring);
    expect(requestedIds).toHaveLength(2);
  });

  test("runs one request at a time", () => {
    const { retry, requestedIds, clock } = createRetryHarness();

    retry.considerLostDrawing(createRingDrawing());
    retry.considerLostDrawing(createLabelDrawing());
    clock.nowInMilliseconds = POINT_RETRY_INTERVAL_IN_MILLISECONDS * 4;
    retry.considerLostDrawing(createRingDrawing());
    clock.nowInMilliseconds *= 2;
    retry.considerLostDrawing(createLabelDrawing());

    expect(requestedIds).toEqual(["ring-1"]);
  });

  test("stops after the maximum number of attempts for a drawing", async () => {
    const { retry, requestedIds, clock, finishRequest } = createRetryHarness();

    async function loseAgain(remainingCount: number): Promise<void> {
      if (remainingCount === 0) {
        return;
      }

      retry.considerLostDrawing(createRingDrawing());
      clock.nowInMilliseconds += POINT_RETRY_INTERVAL_IN_MILLISECONDS;
      await finishRequest();
      await loseAgain(remainingCount - 1);
    }

    await loseAgain(MAXIMUM_POINT_RETRY_COUNT + 3);

    expect(requestedIds).toHaveLength(MAXIMUM_POINT_RETRY_COUNT);
  });

  test("never asks for a freeform figure", () => {
    const { retry, requestedIds, clock } = createRetryHarness();
    const figure = createFigureDrawing([]);

    retry.considerLostDrawing(figure);
    clock.nowInMilliseconds = POINT_RETRY_INTERVAL_IN_MILLISECONDS;
    retry.considerLostDrawing(figure);

    expect(requestedIds).toEqual([]);
  });
});
