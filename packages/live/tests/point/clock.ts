import type { AnswerQuality } from "@ovr/contracts/answer/schema";

import type { RaceClock } from "@ovr/live/point/schema";

type Scheduled = {
  run: () => void;
  atInMilliseconds: number;
};

export type FakeRaceClock = RaceClock & {
  advance: (milliseconds: number) => void;
};

export type HeldAttempt = {
  quality: AnswerQuality;
  signal: AbortSignal;
  answer: (text: string) => void;
  fail: (message: string) => void;
};

export type HeldModels = {
  attempts: HeldAttempt[];
  attempt: (quality: AnswerQuality, signal: AbortSignal) => Promise<string>;
};

export function createFakeRaceClock(): FakeRaceClock {
  let now = 0;
  let scheduled: Scheduled[] = [];

  return {
    now: () => now,
    schedule: (run, delayInMilliseconds) => {
      const added = { run, atInMilliseconds: now + delayInMilliseconds };

      scheduled = [...scheduled, added];

      return () => {
        scheduled = scheduled.filter((waiting) => waiting !== added);
      };
    },
    advance: (milliseconds) => {
      now += milliseconds;

      const due = scheduled.filter((waiting) => waiting.atInMilliseconds <= now);

      scheduled = scheduled.filter((waiting) => waiting.atInMilliseconds > now);

      for (const waiting of due) {
        waiting.run();
      }
    },
  };
}

export function createHeldModels(): HeldModels {
  const attempts: HeldAttempt[] = [];

  return {
    attempts,
    attempt: (quality, signal) => {
      const held = Promise.withResolvers<string>();

      attempts.push({
        quality,
        signal,
        answer: held.resolve,
        fail: (message) => held.reject(new Error(message)),
      });

      return held.promise;
    },
  };
}
