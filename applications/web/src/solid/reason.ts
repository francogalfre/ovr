import { NOOP_LOGGER } from "@ovr/observability/logger";

import type { ObjectRun } from "@/solid/schema";
import { describeSketchFailure } from "@/tools/reason";

export const RATE_LIMIT_REASON = "rate limit reached";

export function reportFailure(message: string, run: ObjectRun): string {
  const isRateLimit = describeSketchFailure(message).reason === RATE_LIMIT_REASON;
  const reason = isRateLimit ? RATE_LIMIT_REASON : message;

  run.isRateLimited ||= isRateLimit;
  (run.dependencies.logger ?? NOOP_LOGGER).withScope("object").warn("object.fallback", { reason });

  return reason;
}
