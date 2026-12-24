import type { RoomFailure, RoomState, RoomStatus } from "@ovr/drawing/room/state";
import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { Logger } from "@ovr/observability/schema";
import type { RoomPose, RoomVector, RoomView } from "@ovr/drawing/room/geometry";

export type MotionSource = {
  prototype: object;
  requestPermission?: () => Promise<string>;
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
};

export type RoomFrameListener = (pose: RoomPose, canvasSize: PixelSize) => void;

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
