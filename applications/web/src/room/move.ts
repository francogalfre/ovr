import type { LiveToolOutput } from "@ovr/contracts/live/contract";
import type { RoomArguments } from "@ovr/contracts/room/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";
import type { RoomSpot, RoomView } from "@ovr/drawing/room/geometry";
import { locateObjectTargets } from "@ovr/drawing/solid/locate";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

import { selectDestination } from "@/room/destination";
import { turnToward } from "@/room/spread";
import { findSpot } from "@/room/spot";
import type { RoomObject } from "@/room/schema/scene";

const NO_SURFACE_MESSAGE =
  "No surface was found there. Ask the user to point the camera at the place and move slowly.";

const UNSEEN_TARGET_MESSAGE = "The target is not in view. Ask the user to show it.";

export async function moveRoomObjects(
  found: readonly RoomObject[],
  roomArguments: RoomArguments,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const { target, name } = roomArguments;
  const located = await locatePoint(roomArguments, dependencies);

  if (target !== undefined && located.point === null) {
    return { error: UNSEEN_TARGET_MESSAGE };
  }

  const point = located.point;
  const view = target === undefined ? dependencies.room.readView() : located.view;
  const spot = view === null ? null : findDestination(view, point, dependencies);

  if (view === null || spot === null) {
    return { error: NO_SURFACE_MESSAGE };
  }

  keepAt(found, view, spot, dependencies);

  return { moved: name };
}

async function locatePoint(
  { target, at, name }: RoomArguments,
  dependencies: ToolDependencies,
): Promise<{ point: RoomArguments["at"] | null; view: RoomView | null }> {
  if (target === undefined) {
    return { point: at ?? null, view: null };
  }

  const located = await locateObjectTargets(
    [{ name, target, label: undefined, emoji: undefined, fromCamera: false }],
    dependencies,
  );

  return { point: located.points.get(normalizeTarget(target)) ?? null, view: located.view };
}

function findDestination(
  view: RoomView,
  point: RoomArguments["at"] | null,
  dependencies: ToolDependencies,
): RoomSpot | null {
  const { videoSize } = dependencies.readViewport();

  return findSpot(selectDestination({ view, videoSize, point: point ?? null }));
}

function keepAt(
  found: readonly RoomObject[],
  view: RoomView,
  { spot }: RoomSpot,
  { solidStore, drawingStore }: ToolDependencies,
): void {
  const turn = turnToward(view.position, spot);

  for (const { id, anchor, model } of found) {
    const moved = { ...anchor, spot, turn };

    if (anchor.panel !== undefined) {
      moved.panel = { ...anchor.panel, toward: view.position };
    }

    solidStore.addSolid(id, { model, anchor: moved });
    drawingStore.keepDrawing(id);
  }
}
