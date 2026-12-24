import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { RequestedObject } from "@ovr/contracts/object/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import type { RoomView } from "@ovr/drawing/room/geometry";
import type {
  LocatedObjects,
  ObjectRun,
  RoomSlot,
  ScreenSlot,
  Slot,
  SlotEntry,
} from "@ovr/drawing/solid/schema";
import { addSign, openTargetSlot, placeSigns } from "@ovr/drawing/solid/signs";
import { isStillWanted } from "@ovr/drawing/solid/wanted";
import { isScreenPicture, removeScreenPictures } from "@ovr/drawing/screen/pictures";

import type { RoomSlotPlan } from "@/room/schema/scene";

export function listEntries({ callId, objectArguments }: ObjectRun): SlotEntry[] {
  return objectArguments.objects.map((requested, index) => ({
    id: `${callId}-object-${index + 1}`,
    index,
    requested,
  }));
}

export async function openRoomEarlySlots(
  entries: readonly SlotEntry[],
  run: ObjectRun,
): Promise<Slot[]> {
  const roomSlots = await openRoomSlots(entries, run, null, run.room.startView);
  const roomIds = new Set(roomSlots.map((slot) => slot.id));
  const screenEntries = entries.filter((entry) => !roomIds.has(entry.id));
  const screenSlots = openScreenSlots(screenEntries, run);

  return sortSlots([...screenSlots, ...roomSlots]);
}

export function openScreenSlots(entries: readonly SlotEntry[], run: ObjectRun): ScreenSlot[] {
  if (entries.length === 0 || !isStillWanted(run) || hasNewerPicture(run)) {
    return [];
  }

  const figures = placeSigns(entries, run);
  const isScreenWide = run.objectArguments.at === null;

  if (isScreenWide && figures.length > 0) {
    removeScreenPictures(run.dependencies.drawingStore);
  }

  return entries.flatMap(({ id, index, requested }, position): ScreenSlot[] => {
    const figure = figures[position];

    if (figure === undefined) {
      return [];
    }

    addSign({ id, target: requested.name, figure, isScreenWide }, run);

    return [{ kind: "screen", id, index, figure }];
  });
}

type LocatedEntry = {
  entry: SlotEntry;
  point: NormalizedPoint;
};

export async function settleSlots(
  early: readonly Slot[],
  entries: readonly SlotEntry[],
  run: ObjectRun,
): Promise<Slot[]> {
  const located = locateEntries(entries, run);
  const roomSlots = await openRoomTargets(located, run);
  const targeted = buildTargeted(located, roomSlots);
  const roomEarly = early.filter((slot): slot is RoomSlot => slot.kind === "room");
  const screenSlots = selectScreenSlots(early, entries, targeted, roomEarly, run);
  openTargetSigns(targeted, run);

  return sortSlots([...screenSlots, ...roomEarly, ...targeted]);
}

function locateEntries(entries: readonly SlotEntry[], run: ObjectRun): LocatedEntry[] {
  return entries.flatMap((entry) => {
    const point = findPoint(entry.requested, run.located);

    return point === undefined ? [] : [{ entry, point }];
  });
}

async function openRoomTargets(
  located: readonly LocatedEntry[],
  run: ObjectRun,
): Promise<(RoomSlot | undefined)[]> {
  if (!run.room.isOn) {
    return [];
  }

  return Promise.all(
    located.map(({ entry, point }) =>
      openRoomTargetSlot(entry, point, run, run.located?.view ?? null),
    ),
  );
}

function buildTargeted(
  located: readonly LocatedEntry[],
  roomSlots: readonly (RoomSlot | undefined)[],
): Slot[] {
  return located.map(({ entry, point }, position) => {
    const roomSlot = roomSlots[position];

    if (roomSlot !== undefined) {
      return roomSlot;
    }

    return {
      kind: "target",
      id: entry.id,
      index: entry.index,
      target: entry.requested.target ?? "",
      point,
    };
  });
}

function selectScreenSlots(
  early: readonly Slot[],
  entries: readonly SlotEntry[],
  targeted: readonly Slot[],
  roomEarly: readonly RoomSlot[],
  run: ObjectRun,
): ScreenSlot[] {
  const targetedIds = new Set(targeted.map((slot) => slot.id));
  const roomEarlyIds = new Set(roomEarly.map((slot) => slot.id));
  const onScreen = entries.filter((entry) => !targetedIds.has(entry.id));
  const screenOnScreen = onScreen.filter((entry) => !roomEarlyIds.has(entry.id));
  const screenEarly = early.filter((slot): slot is ScreenSlot => slot.kind === "screen");
  const isUnchanged = screenOnScreen.every(({ requested }) => requested.target === undefined);

  return isUnchanged ? screenEarly : openScreenSlots(screenOnScreen, run);
}

function openTargetSigns(targeted: readonly Slot[], run: ObjectRun): void {
  for (const slot of targeted) {
    if (slot.kind === "target") {
      openTargetSlot(slot, run);
    }
  }
}

async function openRoomSlots(
  entries: readonly SlotEntry[],
  run: ObjectRun,
  points: ReadonlyMap<string, NormalizedPoint> | null,
  view: RoomView | null,
): Promise<RoomSlot[]> {
  if (!run.room.isOn) {
    return [];
  }

  if (view === null) {
    for (const entry of entries) {
      run.room.retry[entry.index] = true;
    }

    return [];
  }

  const { planRoomAnchors } = await import("@/room/plan");
  const plans = planRoomAnchors({
    entries,
    objectArguments: run.objectArguments,
    view,
    videoSize: run.dependencies.readViewport().videoSize,
    points,
  });
  const slots = await Promise.all(
    entries.map((entry) => openRoomSlot(entry, plans.get(entry.index), run)),
  );

  return slots.filter((slot): slot is RoomSlot => slot !== null);
}

async function openRoomTargetSlot(
  entry: SlotEntry,
  point: NormalizedPoint,
  run: ObjectRun,
  view: RoomView | null,
): Promise<RoomSlot | undefined> {
  if (entry.requested.target === undefined) {
    return undefined;
  }

  const points = new Map([[normalizeTarget(entry.requested.target), point]]);

  return (await openRoomSlots([entry], run, points, view))[0];
}

async function openRoomSlot(
  entry: SlotEntry,
  plan: RoomSlotPlan | undefined,
  run: ObjectRun,
): Promise<RoomSlot | null> {
  if (plan === undefined) {
    run.room.retry[entry.index] = true;

    return null;
  }

  const { openRoomPlaceholder } = await import("@/room/place");
  const isOpened = await openRoomPlaceholder({
    id: entry.id,
    callId: run.callId,
    requested: entry.requested,
    anchor: plan.anchor,
    dependencies: run.dependencies,
  });

  if (!isOpened) {
    run.room.retry[entry.index] = true;

    return null;
  }

  return {
    kind: "room",
    id: entry.id,
    index: entry.index,
    anchor: plan.anchor,
    target: entry.requested.target,
    point: plan.point,
  };
}

function hasNewerPicture({ callId, earlierDrawingIds, dependencies }: ObjectRun): boolean {
  return dependencies.drawingStore
    .getDrawings()
    .some(
      ({ drawing }) =>
        isScreenPicture(drawing) &&
        !earlierDrawingIds.has(drawing.id) &&
        !drawing.id.startsWith(`${callId}-`),
    );
}

function findPoint({ target }: RequestedObject, located: LocatedObjects | null) {
  return target === undefined ? undefined : located?.points.get(normalizeTarget(target));
}

function sortSlots(slots: readonly Slot[]): Slot[] {
  return slots.toSorted((first, second) => first.index - second.index);
}
