import type { Object3D } from "three";

import type { ObjectArguments, RequestedObject } from "@ovr/contracts/object/schema";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";
import type { RoomAnchor, RoomSpot, RoomView } from "@ovr/drawing/room/geometry";
import type { SolidStore } from "@ovr/drawing/solid/schema";

export type RoomSceneDependencies = {
  drawingStore: DrawingStore;
  solidStore: SolidStore;
};

export type RoomObject = {
  id: string;
  anchor: RoomAnchor;
  model: Object3D;
};

export type RoomPlanEntry = {
  id: string;
  index: number;
  requested: RequestedObject;
};

export type RoomPlanRequest = {
  entries: readonly RoomPlanEntry[];
  objectArguments: ObjectArguments;
  view: RoomView;
  videoSize: PixelSize;
  points: ReadonlyMap<string, NormalizedPoint> | null;
};

export type RoomSlotPlan = {
  anchor: RoomAnchor;
  point: NormalizedPoint | null;
};

export type RoomPlannedSpot = {
  entry: RoomPlanEntry;
  point: NormalizedPoint | null;
  spot: RoomSpot;
  unitsPerMeter: number;
};

export type RoomPlaceholderRequest = {
  id: string;
  callId: string;
  requested: RequestedObject;
  anchor: RoomAnchor;
  dependencies: RoomSceneDependencies;
};

export type RoomWriteRequest = {
  id: string;
  callId: string;
  requested: RequestedObject;
  model: Object3D;
  anchor: RoomAnchor;
  dependencies: RoomSceneDependencies;
};
