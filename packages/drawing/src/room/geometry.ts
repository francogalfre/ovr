import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import type { NormalizedPoint, PixelSize } from "@ovr/contracts/overlay/schema";

export type RoomVector = readonly [number, number, number];

export type RoomRotation = readonly [number, number, number, number];

export type RoomPose = {
  position: RoomVector;
  rotation: RoomRotation;
  projection: readonly number[];
};

export type RoomView = RoomPose & {
  points: readonly RoomVector[];
  canvasSize: PixelSize;
};

export type RoomRay = {
  origin: RoomVector;
  direction: RoomVector;
};

export type CanvasPoint = {
  horizontal: number;
  vertical: number;
};

export type RoomAnchor = {
  kind: "room";
  name: string;
  label: string;
  spot: RoomVector;
  widthInUnits: number;
  turn: number;
  isBuilding?: boolean;
  target?: string;
  panel?: RoomPanel;
};

export type RoomPanel = {
  figure: SketchFigure;
  sideInPixels: number;
  widthInPixels: number;
  heightInPixels: number;
  toward: RoomVector;
};

export type PoseReading = {
  pose: RoomPose;
  isTracking: boolean;
};

export type RoomSpot = {
  spot: RoomVector;
  distanceInUnits: number;
};

export type SpotRequest = {
  view: RoomView;
  point: CanvasPoint;
};

export type SpreadRequest = {
  view: RoomView;
  widths: readonly number[];
};

export type ImagePointRequest = {
  point: NormalizedPoint;
  videoSize: PixelSize;
  canvasSize: PixelSize;
};

export type DestinationRequest = {
  view: RoomView;
  videoSize: PixelSize;
  point: NormalizedPoint | null | undefined;
};
