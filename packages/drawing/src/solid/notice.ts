import { selectNoticeMessages } from "@ovr/drawing/solid/messages";
import type { ObjectRun } from "@ovr/drawing/solid/schema";

export function announceFailures(run: ObjectRun): void {
  const { states, objectArguments, dependencies, announcedFailureIndices } = run;
  const messages = selectNoticeMessages(dependencies.language);
  const names = objectArguments.objects.flatMap(({ label, name }, index) => {
    if (states[index] !== "failed" || announcedFailureIndices.has(index)) {
      return [];
    }

    announcedFailureIndices.add(index);

    return [label ?? name];
  });

  if (names.length === 0) {
    return;
  }

  const advice = run.isRateLimited ? messages.rateLimit : messages.retry;

  dependencies.showNotice(`${messages.unshown}: ${names.join(", ")}. ${advice}`);
}

export function announceNoSurface(run: ObjectRun): void {
  if (run.room.announcedNoSurface) {
    return;
  }

  run.room.announcedNoSurface = true;

  const messages = selectNoticeMessages(run.dependencies.language);

  run.dependencies.showNotice(messages.noSurface);
}
