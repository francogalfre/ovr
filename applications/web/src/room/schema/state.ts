import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { Logger } from "@ovr/observability/schema";

import type { RoomPose, RoomVector, RoomView } from "@/room/schema/geometry";

export type MotionSource = {
  prototype: object;
  requestPermission?: () => Promise<string>;
};

export type RoomFailure = "denied" | "failed" | "interrupted";

export type RoomStatus = "off" | "loading" | "searching" | "ready" | "lost";

export type RoomState = {
  isOn: boolean;
  status: RoomStatus;
  failure: RoomFailure | null;
};

export type RoomStore = {
  subscribe: (listener: () => void) => () => void;
  getState: () => RoomState;
  turnOn: () => void;
  turnOff: (failure?: RoomFailure) => void;
  beginEntry: () => number;
  isEntryCurrent: (entry: number) => boolean;
  reportStatus: (status: RoomStatus) => void;
  recordPose: (pose: RoomPose, canvasSize: PixelSize) => void;
  readView: () => RoomView | null;
  connectPoints: (readPoints: () => readonly RoomVector[]) => void;
  onFrame: (listener: RoomFrameListener) => () => void;
  scaleFor: (distanceInUnits: number) => number;
};

export type RoomFrameListener = (pose: RoomPose, canvasSize: PixelSize) => void;

export type RoomTools = Pick<RoomStore, "getState" | "readView" | "scaleFor">;

export type RoomControls = {
  isSupported: boolean;
  isOn: boolean;
  status: RoomStatus;
  failure: RoomFailure | null;
  toggle: () => void;
};

export type RoomModeRequest = {
  releaseCamera: () => void;
};

export type RoomEntryRequest = {
  store: RoomStore;
  releaseCamera: () => void;
  requestPermission: () => Promise<boolean>;
  logger: Logger;
};
