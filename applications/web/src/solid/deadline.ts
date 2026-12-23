import type { Deadline } from "@/solid/schema";

const SKETCH_SHARE_RATIO = 0.25;

export const DEADLINE_MESSAGE = "it took too long";

export function startDeadline(totalInMilliseconds: number): Deadline {
  const endsAtInMilliseconds = performance.now() + totalInMilliseconds;

  return {
    limit: (work, reserveInMilliseconds) =>
      limitWork(work, endsAtInMilliseconds - reserveInMilliseconds - performance.now()),
    sketchReserveInMilliseconds: totalInMilliseconds * SKETCH_SHARE_RATIO,
  };
}

async function limitWork<Answer>(
  work: Promise<Answer>,
  timeoutInMilliseconds: number,
): Promise<Answer> {
  const expiry = Promise.withResolvers<never>();
  const timeoutId = globalThis.setTimeout(
    () => expiry.reject(new Error(DEADLINE_MESSAGE)),
    Math.max(0, timeoutInMilliseconds),
  );

  try {
    return await Promise.race([work, expiry.promise]);
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
