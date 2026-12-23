import { selectNoticeMessages } from "@/solid/messages";
import type { ObjectRun } from "@/solid/schema";

export function announceFailures({ states, objectArguments, ...run }: ObjectRun): void {
  const messages = selectNoticeMessages(run.dependencies.language);
  const names = objectArguments.objects
    .filter((_, index) => states[index] === "failed")
    .map(({ label, name }) => label ?? name);
  const advice = run.isRateLimited ? messages.rateLimit : messages.retry;

  run.dependencies.showNotice(`${messages.unshown}: ${names.join(", ")}. ${advice}`);
}
