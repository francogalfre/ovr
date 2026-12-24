import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";
import type { RoomAnchor, RoomView } from "@ovr/drawing/room/geometry";
import { planPanels } from "@ovr/drawing/room/panel";
import type { PlannedPanel } from "@ovr/drawing/room/panel";
import type { Viewport } from "@ovr/drawing/screen/schema";

import { selectDestination } from "@/room/destination";
import { writeRoomObject } from "@/room/place";
import type { RoomSceneDependencies } from "@/room/schema/scene";
import { findSpot } from "@/room/spot";
import { turnToward } from "@/room/spread";

export type RoomSketch = {
  subject: string;
  figure: SketchFigure;
};

export type RoomSketchRequest = Viewport & {
  callId: string;
  view: RoomView;
  at: NormalizedPoint;
  sketches: readonly RoomSketch[];
  dependencies: RoomSceneDependencies;
};

export async function placeRoomSketches(request: RoomSketchRequest): Promise<string[]> {
  const { view, at, videoSize, displaySize, sketches } = request;
  const surface = findSpot(selectDestination({ view, videoSize, point: at }));
  const panels = planPanels({
    view,
    videoSize,
    displaySize,
    at,
    fallbackSpot: surface?.spot ?? null,
    figures: sketches.map(({ figure }) => figure),
  });
  const { Group } = await import("three");

  return panels.flatMap((planned, index) => {
    const subject = sketches[index]?.subject ?? "sketch";
    const isWritten = writeRoomObject({
      id: `${request.callId}-sketch-${index + 1}`,
      callId: request.callId,
      requested: {
        name: subject,
        label: undefined,
        emoji: undefined,
        target: undefined,
        fromCamera: false,
        centimeters: undefined,
      },
      model: new Group(),
      anchor: buildPanelAnchor(subject, planned, view),
      dependencies: request.dependencies,
    });

    return isWritten ? [subject] : [];
  });
}

function buildPanelAnchor(subject: string, planned: PlannedPanel, view: RoomView): RoomAnchor {
  const { spot, widthInUnits, panel } = planned;

  return {
    kind: "room",
    name: subject,
    label: panel.figure.label ?? subject.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH),
    spot,
    widthInUnits,
    turn: turnToward(view.position, spot),
    panel,
  };
}
