import type { RoomFailure, RoomState, RoomStatus } from "@ovr/drawing/room/state";
import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { RoomPose, RoomVector, RoomView } from "@ovr/drawing/room/geometry";

export type MotionSource = {
  prototype: object;
  requestPermission?: () => Promise<string>;
};

export type RoomStore = {
  subscribe: (listener: () => void) => () => void;
  getState: () => RoomState;
  turnOn: (status?: "waiting" | "loading") => void;
  allow: () => void;
  turnOff: (failure?: RoomFailure) => void;
  reportStatus: (status: RoomStatus) => void;
  recordPose: (pose: RoomPose, canvasSize: PixelSize) => void;
  readPose: () => RoomPose | null;
  readView: () => RoomView | null;
  connectPoints: (readPoints: () => readonly RoomVector[]) => void;
  onFrame: (listener: RoomFrameListener) => () => void;
};

export type RoomFrameListener = (pose: RoomPose, canvasSize: PixelSize) => void;

export type RoomModeRequest = {
  releaseCamera: () => void;
};
