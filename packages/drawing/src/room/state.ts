import type { RoomView } from "@ovr/drawing/room/geometry";

export type RoomFailure = "denied" | "failed" | "interrupted";

export type RoomStatus = "off" | "loading" | "searching" | "ready" | "lost";

export type RoomState = {
  isOn: boolean;
  status: RoomStatus;
  failure: RoomFailure | null;
};

export type RoomTools = {
  getState: () => RoomState;
  readView: () => RoomView | null;
};
