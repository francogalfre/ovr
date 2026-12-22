import type { DeadlineRequest } from "@ovr/live/provider/schema";

export function settleBeforeDeadline({
  answer,
  timeoutInMilliseconds,
  timeoutMessage,
}: DeadlineRequest): Promise<string> {
  const deadline = Promise.withResolvers<never>();
  const timeoutId = globalThis.setTimeout(
    () => deadline.reject(new Error(timeoutMessage)),
    timeoutInMilliseconds,
  );

  return Promise.race([answer, deadline.promise]).finally(() => globalThis.clearTimeout(timeoutId));
}
