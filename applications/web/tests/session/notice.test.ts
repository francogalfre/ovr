import { describe, expect, test } from "bun:test";

import { createNoticeBoard } from "@/session/notice";

function createBoard() {
  const shown: string[] = [];
  const pending = new Map<number, () => void>();
  const delays: number[] = [];
  let nextTimerId = 0;
  const showNotice = createNoticeBoard({
    timers: {
      scheduleTimeout: (callback, delay) => {
        nextTimerId += 1;
        pending.set(nextTimerId, callback);
        delays.push(delay);

        return nextTimerId;
      },
      cancelTimeout: (timerId) => void pending.delete(timerId),
    },
    show: (text) => shown.push(text),
  });

  function runTimers(): void {
    for (const callback of pending.values()) {
      callback();
    }

    pending.clear();
  }

  return { showNotice, shown, delays, runTimers };
}

describe("createNoticeBoard", () => {
  test("clears a notice after six seconds", () => {
    const { showNotice, shown, delays, runTimers } = createBoard();

    showNotice("first");
    runTimers();

    expect(shown).toEqual(["first", ""]);
    expect(delays).toEqual([6000]);
  });

  test("keeps the next notice for its own six seconds", () => {
    const { showNotice, shown, runTimers } = createBoard();

    showNotice("first");
    showNotice("second");
    runTimers();

    expect(shown).toEqual(["first", "second", ""]);
  });
});
