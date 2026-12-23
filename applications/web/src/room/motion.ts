import type { Logger } from "@ovr/observability/schema";

import type { MotionSource } from "@/room/schema/state";

const GRANTED_ANSWER = "granted";

export async function requestMotionPermission(
  sources: readonly MotionSource[],
  logger: Logger,
): Promise<boolean> {
  try {
    const settled = await Promise.all(sources.map(askSource));

    return settled.every((answer) => answer === GRANTED_ANSWER);
  } catch (error) {
    logger.warn("room.motion.failed", {
      reason: error instanceof Error ? error.message : "",
    });

    return false;
  }
}

function askSource(source: MotionSource): Promise<string> {
  return source.requestPermission?.() ?? Promise.resolve(GRANTED_ANSWER);
}
