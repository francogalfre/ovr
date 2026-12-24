import type { ObjectRun } from "@ovr/drawing/solid/schema";

export function isStillWanted({ dependencies, clearCount, room }: ObjectRun): boolean {
  return (
    dependencies.solidStore.readClearCount() === clearCount &&
    dependencies.isCurrentSession() &&
    (room.isOn || dependencies.isSameCamera())
  );
}

export function canStillAsk(run: ObjectRun): boolean {
  return !run.isRateLimited && isStillWanted(run);
}
