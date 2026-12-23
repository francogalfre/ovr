import type { ObjectArguments } from "@ovr/contracts/object/schema";

import { startDeadline } from "@/solid/deadline";
import { fillSlot } from "@/solid/fill";
import { joinJob } from "@/solid/jobs";
import { locateObjectTargets } from "@/solid/locate";
import { announceFailures } from "@/solid/notice";
import { reportFailure } from "@/solid/reason";
import { captureReferencePicture } from "@/solid/reference";
import type { LocatedObjects, ObjectRun, Slot, SlotEntry } from "@/solid/schema";
import { listEntries, openScreenSlots, settleSlots } from "@/solid/slots";
import type { ToolDependencies } from "@/tools/schema";

export function startRun(
  callId: string,
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): ObjectRun {
  const objects = keepOneFromCamera(objectArguments.objects);
  const run: ObjectRun = {
    callId,
    objectArguments: { ...objectArguments, objects },
    dependencies,
    clearCount: dependencies.solidStore.readClearCount(),
    earlierDrawingIds: new Set(dependencies.drawingStore.getDrawings().map((e) => e.drawing.id)),
    states: objects.map(() => "building"),
    jobs: [],
    failures: [],
    reference: captureReferencePicture(objects, dependencies),
    referenceReason: null,
    located: null,
    isSupported: true,
    isRateLimited: false,
    hasAnswered: false,
  };

  checkSupport(run);

  return run;
}

export async function buildObjects(run: ObjectRun): Promise<void> {
  const entries = listEntries(run);
  const early = openScreenSlots(
    entries.filter(({ requested }) => requested.target === undefined),
    run,
  );

  run.jobs = entries.map((entry) => joinJob(entry, run));

  const placing = placeSlots(early, entries, run);

  await Promise.all(entries.map((entry) => settleObject(entry, placing, run)));
}

function keepOneFromCamera(objects: ObjectArguments["objects"]): ObjectArguments["objects"] {
  const shownIndex = objects.findIndex((requested) => requested.fromCamera);

  return objects.map((requested, index) => ({ ...requested, fromCamera: index === shownIndex }));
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
  early: ReturnType<typeof openScreenSlots>,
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

    return { points: new Map(), reference: null };
  }
}

async function settleObject(
  entry: SlotEntry,
  placing: Promise<Slot[]>,
  run: ObjectRun,
): Promise<void> {
  const job = run.jobs[entry.index];

  if (job === undefined) {
    return;
  }

  const [object, slots] = await Promise.all([job.preparing, placing]);
  const slot = slots.find((candidate) => candidate.index === entry.index);
  const state = fillSlot({ slot, job, entryId: entry.id, object, run });

  run.states[entry.index] = state;

  if (object.failure !== null) {
    run.failures.push(object.failure);
  }

  if (state === "failed" && run.hasAnswered) {
    announceFailures(run);
  }
}
