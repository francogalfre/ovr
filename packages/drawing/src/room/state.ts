import type { RoomView } from "@ovr/drawing/room/geometry";

export type RoomFailure = "denied" | "failed" | "interrupted";

export type RoomStatus = "off" | "waiting" | "loading" | "searching" | "ready" | "lost";

export type RoomState = {
  isOn: boolean;
  status: RoomStatus;
  failure: RoomFailure | null;
  run: number;
};

export type RoomTools = {
  getState: () => RoomState;
  readView: () => RoomView | null;
};
