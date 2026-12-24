import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import type {
  FillRequest,
  ObjectState,
  ObjectRun,
  RoomSlot,
  ShownObject,
  Slot,
} from "@ovr/drawing/solid/schema";
import { isStillWanted } from "@ovr/drawing/solid/wanted";
import { placeSketches } from "@ovr/drawing/screen/place";

import { planRoomAnchors } from "@/room/plan";
import { readRoomAnchor, removeRoomObject, settleRoomAnchor, writeRoomObject } from "@/room/place";
import type { RoomSlotPlan } from "@/room/schema/scene";

export function fillRoomSlot(request: FillRequest, slot: RoomSlot): ObjectState {
  const { shown, run } = request;

  if (isRoomSlotOutdated(request, slot)) {
    removeRoomObject(slot.id, run.dependencies);

    return "replaced";
  }

  if (shown.model === null || !run.dependencies.room.getState().isOn) {
    removeRoomObject(slot.id, run.dependencies);

    return placeOnScreen(slot.id, shown, run, slot.point ?? run.objectArguments.at);
  }

  const anchor = settleRoomAnchor(readRoomAnchor(slot.id, run.dependencies) ?? slot.anchor);
  const isWritten = writeRoomObject({
    id: slot.id,
    callId: run.callId,
    requested: shown.requested,
    model: shown.model,
    anchor,
    dependencies: run.dependencies,
  });

  return isWritten ? "shown" : "replaced";
}

export function retryRoomPlacement(request: FillRequest, slot: Slot): ObjectState | null {
  const { shown, run } = request;

  if (
    run.room.retry[slot.index] !== true ||
    shown.model === null ||
    !run.dependencies.room.getState().isOn
  ) {
    return null;
  }

  run.room.retry[slot.index] = false;

  const plan = planRetry(request, slot);

  if (plan === undefined) {
    run.room.noSurface = true;

    return null;
  }

  run.dependencies.drawingStore.removeDrawing(slot.id);

  const isWritten = writeRoomObject({
    id: slot.id,
    callId: run.callId,
    requested: shown.requested,
    model: shown.model,
    anchor: settleRoomAnchor(plan.anchor),
    dependencies: run.dependencies,
  });

  return isWritten ? "shown" : "replaced";
}

function planRetry({ run, shown }: FillRequest, slot: Slot): RoomSlotPlan | undefined {
  const view = run.dependencies.room.readView();

  if (view === null) {
    return undefined;
  }

  const points =
    slot.kind === "target"
      ? new Map([[normalizeTarget(slot.target), slot.point]])
      : (run.located?.points ?? null);

  return planRoomAnchors({
    entries: [{ id: slot.id, index: slot.index, requested: shown.requested }],
    objectArguments: run.objectArguments,
    view,
    videoSize: run.dependencies.readViewport().videoSize,
    points,
  }).get(slot.index);
}

function placeOnScreen(
  id: string,
  shown: ShownObject,
  run: ObjectRun,
  at: NormalizedPoint | null,
): ObjectState {
  if (shown.model === null && shown.strokes.length === 0) {
    return "failed";
  }

  const [figure] = placeSketches({
    pictures: [
      { subject: shown.requested.name, label: shown.requested.label, strokes: shown.strokes },
    ],
    placement: run.objectArguments.placement,
    at,
    size: run.objectArguments.size,
    isMirrored: run.dependencies.isMirrored,
    ...run.dependencies.readViewport(),
  });

  if (figure === undefined) {
    return "failed";
  }

  run.dependencies.drawingStore.addDrawing({
    id,
    kind: "figure",
    style: "normal",
    target: shown.requested.name,
    figures: [figure],
  });

  if (shown.model !== null) {
    run.dependencies.solidStore.addSolid(id, { model: shown.model, anchor: { kind: "figure" } });
  }

  run.dependencies.drawingStore.keepDrawing(id);

  return shown.model === null ? "sketched" : "shown";
}

function isRoomSlotOutdated(request: FillRequest, slot: RoomSlot): boolean {
  const { job, entryId, run } = request;

  return job.slotId !== entryId || !isStillWanted(run) || hasNewerRoomObjectAt(slot, run);
}

function hasNewerRoomObjectAt(slot: RoomSlot, run: ObjectRun): boolean {
  if (slot.target === undefined) {
    return false;
  }

  const target = normalizeTarget(slot.target);
  const { solidStore } = run.dependencies;

  return solidStore.listSolidIds().some((id) => {
    if (run.earlierDrawingIds.has(id) || id.startsWith(`${run.callId}-`)) {
      return false;
    }

    const anchor = solidStore.findSolid(id)?.anchor;

    return (
      anchor?.kind === "room" &&
      anchor.target !== undefined &&
      normalizeTarget(anchor.target) === target
    );
  });
}
