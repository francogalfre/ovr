import type { Object3D } from "three";

import type { ObjectArguments } from "@ovr/contracts/object/schema";
import type { DrawingStore } from "@ovr/contracts/overlay/drawing";

import type { RoomAnchor, RoomView } from "@/room/schema/geometry";
import type { LocatedObjects, ShownObject, SolidStore } from "@/solid/schema";

export type RoomSceneDependencies = {
  drawingStore: DrawingStore;
  solidStore: SolidStore;
};

export type RoomObjectsRequest = {
  callId: string;
  objectArguments: ObjectArguments;
  rawArguments: unknown;
  objects: readonly ShownObject[];
  located: LocatedObjects;
  startView: RoomView | null;
};

export type RoomObjects = {
  remaining: readonly ShownObject[];
  inRoom: string[];
  isWithoutSurface: boolean;
};

export type RoomPlacementPlan = {
  request: RoomObjectsRequest;
  buildable: readonly ShownObject[];
};

export type RoomObject = {
  id: string;
  anchor: RoomAnchor;
  model: Object3D;
};
