import type { ObjectArguments } from "@ovr/contracts/object/schema";
import { startDeadline } from "@ovr/drawing/solid/deadline";
import { joinJob } from "@ovr/drawing/solid/jobs";
import { locateObjectTargets } from "@ovr/drawing/solid/locate";
import { announceFailures, announceNoSurface } from "@ovr/drawing/solid/notice";
import { reportFailure } from "@ovr/drawing/solid/reason";
import { captureReferencePicture } from "@ovr/drawing/solid/reference";
import type { LocatedObjects, ObjectRun, Slot, SlotEntry } from "@ovr/drawing/solid/schema";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import { fillSlot } from "@/drawing/solid/fill";
import {
  listEntries,
  openRoomEarlySlots,
  openScreenSlots,
  settleSlots,
} from "@/drawing/solid/slots";

export function startRun(
  callId: string,
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): ObjectRun {
  const run: ObjectRun = {
    callId,
    objectArguments,
    dependencies,
    clearCount: dependencies.solidStore.readClearCount(),
    earlierDrawingIds: new Set(
      dependencies.drawingStore.getDrawings().map((drawingEntry) => drawingEntry.drawing.id),
    ),
    states: objectArguments.objects.map(() => "building"),
    jobs: [],
    failures: [],
    announcedFailureIndices: new Set(),
    reference: captureReferencePicture(objectArguments.objects, dependencies),
    referenceReason: null,
    located: null,
    isSupported: true,
    isRateLimited: false,
    hasAnswered: false,
    room: {
      startView: dependencies.room.readView(),
      isOn: dependencies.room.getState().isOn,
      retry: objectArguments.objects.map(() => false),
      noSurface: false,
      announcedNoSurface: false,
    },
  };

  checkSupport(run);

  return run;
}

export async function buildObjects(run: ObjectRun): Promise<void> {
  const entries = listEntries(run);
  const screenEntries = entries.filter(({ requested }) => requested.target === undefined);
  const early = run.room.isOn
    ? await openRoomEarlySlots(screenEntries, run)
    : openScreenSlots(screenEntries, run);

  run.jobs = entries.map((entry) => joinJob(entry, run));

  const placing = placeSlots(early, entries, run);

  await Promise.all(entries.map((entry) => settleObject(entry, placing, run)));
}

function checkSupport(run: ObjectRun): void {
  try {
    run.dependencies.checkSolidSupport();
  } catch (error) {
    run.isSupported = false;
    run.failures.push(reportFailure(error instanceof Error ? error.message : "", run));
  }
}

async function placeSlots(
  early: readonly Slot[],
  entries: readonly SlotEntry[],
  run: ObjectRun,
): Promise<Slot[]> {
  run.referenceReason = (await run.reference).reason;
  run.located = await locateInTime(run);

  return settleSlots(early, entries, run);
}

async function locateInTime({ objectArguments, dependencies }: ObjectRun): Promise<LocatedObjects> {
  const { objectDeadlineInMilliseconds, solidClock } = dependencies;
  const deadline = startDeadline(objectDeadlineInMilliseconds, solidClock);

  try {
    return await deadline.limit(locateObjectTargets(objectArguments.objects, dependencies), 0);
  } catch {
    dependencies.logger?.warn("object.target.failed", { reason: "deadline" });

    return { points: new Map(), reference: null, view: null };
  }
}

async function settleObject(
  entry: SlotEntry,
  placing: Promise<Slot[]>,
  run: ObjectRun,
): Promise<void> {
  const job = run.jobs[entry.index];

  if (job === undefined) {
    run.dependencies.solidStore.removeSign(entry.id);

    return;
  }

  const [shown, slots] = await Promise.all([job.preparing, placing]);
  const slot = slots.find((candidate) => candidate.index === entry.index);
  const hadNoSurface = run.room.noSurface;
  const state = await fillSlot({ slot, job, entryId: entry.id, shown, run });

  run.states[entry.index] = state;

  if (shown.failure !== null) {
    run.failures.push(shown.failure);
  }

  if (state === "failed" && run.hasAnswered) {
    announceFailures(run);
  }

  if (!hadNoSurface && run.room.noSurface && run.hasAnswered) {
    announceNoSurface(run);
  }
}
