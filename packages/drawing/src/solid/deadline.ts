import type { Deadline, SolidClock } from "@ovr/drawing/solid/schema";

const SKETCH_SHARE_RATIO = 0.25;

export const DEADLINE_MESSAGE = "it took too long";

export function startDeadline(totalInMilliseconds: number, clock: SolidClock): Deadline {
  const endsAtInMilliseconds = clock.now() + totalInMilliseconds;

  return {
    limit: (work, reserveInMilliseconds) => {
      const left = endsAtInMilliseconds - reserveInMilliseconds - clock.now();
      const expiry = clock.wait(Math.max(0, left)).then(() => {
        throw new Error(DEADLINE_MESSAGE);
      });

      return Promise.race([work, expiry]);
    },
    sketchReserveInMilliseconds: totalInMilliseconds * SKETCH_SHARE_RATIO,
  };
}
