export function withDeadline<Outcome>(
  operation: Promise<Outcome>,
  deadlineInMilliseconds: number,
): Promise<Outcome> {
  const deadline = Promise.withResolvers<never>();
  const timeoutId = globalThis.setTimeout(
    () => deadline.reject(new Error("The database did not answer in time")),
    deadlineInMilliseconds,
  );

  return Promise.race([operation, deadline.promise]).finally(() =>
    globalThis.clearTimeout(timeoutId),
  );
}
