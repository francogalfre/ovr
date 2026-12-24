import type { RequestedObject } from "@ovr/contracts/object/schema";

import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import { prepareObject } from "@ovr/drawing/solid/plan";
import type { ObjectRun, SlotEntry, SolidJob } from "@ovr/drawing/solid/schema";
import { isStillWanted } from "@ovr/drawing/solid/wanted";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";

const LEADING_ARTICLE = /^(a|an|the) /;

export function isShowingAll(
  objects: readonly RequestedObject[],
  { solidStore, drawingStore }: ObjectDependencies,
): boolean {
  const drawnIds = new Set(drawingStore.getDrawings().map(({ drawing }) => drawing.id));

  return objects.every((requested) => {
    const job = solidStore.findJob(buildJobKey(requested));

    return job !== null && job.isWanted() && drawnIds.has(job.slotId);
  });
}

export function listRoomBuildingNames(
  objects: readonly RequestedObject[],
  { solidStore, drawingStore, room }: ObjectDependencies,
): string[] {
  const drawnIds = new Set(drawingStore.getDrawings().map(({ drawing }) => drawing.id));

  return objects.flatMap((requested) => {
    const job = solidStore.findJob(buildJobKey(requested));

    if (job === null || !job.isWanted() || !drawnIds.has(job.slotId)) {
      return [];
    }

    const anchor = solidStore.findSolid(job.slotId)?.anchor;

    return room.getState().isOn && anchor?.kind === "room" && anchor.isBuilding === true
      ? [requested.name]
      : [];
  });
}

export function joinJob(entry: SlotEntry, run: ObjectRun): SolidJob {
  const { solidStore } = run.dependencies;
  const key = buildJobKey(entry.requested);
  const running = solidStore.findJob(key);

  if (running !== null && running.isWanted() && !running.slotId.startsWith(`${run.callId}-`)) {
    return takeOver(running, entry, run);
  }

  const job = {
    preparing: prepareObject(entry.requested, run),
    slotId: entry.id,
    isWanted: () => isStillWanted(run),
  };

  solidStore.addJob(key, job);
  const remove = () => solidStore.removeJob(key, job);
  void job.preparing.then(remove, remove);

  return job;
}

function takeOver(job: SolidJob, { id }: SlotEntry, { dependencies }: ObjectRun): SolidJob {
  dependencies.solidStore.removeSign(job.slotId);
  dependencies.drawingStore.removeDrawing(job.slotId);
  job.slotId = id;

  return job;
}

function buildJobKey({ name, target, fromCamera }: RequestedObject): string {
  const normalizedName = normalizeTarget(name).replace(LEADING_ARTICLE, "");

  return [normalizedName, normalizeTarget(target ?? ""), fromCamera].join("|");
}
