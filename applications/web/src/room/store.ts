import type { RoomState } from "@ovr/drawing/room/state";
import type { RoomPose, RoomVector, RoomView } from "@ovr/drawing/room/geometry";
import type { PixelSize } from "@ovr/contracts/overlay/schema";

import type { RoomFrameListener, RoomStore } from "@/room/schema/state";

const OFF_STATE: RoomState = { isOn: false, status: "off", failure: null };

const readNoPoints = (): readonly RoomVector[] => [];

export function createRoomStore(): RoomStore {
  let state = OFF_STATE;
  let latest: (RoomPose & { canvasSize: PixelSize }) | null = null;
  let readPoints = readNoPoints;
  let entry = 0;
  const listeners = new Set<() => void>();
  const frameListeners = new Set<RoomFrameListener>();

  function publish(next: RoomState): void {
    state = next;
    listeners.forEach((listener) => listener());
  }

  function forget(): void {
    latest = null;
    readPoints = readNoPoints;
  }

  return {
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    getState: () => state,
    turnOn: () => {
      entry += 1;
      forget();
      publish({ isOn: true, status: "loading", failure: null });
    },
    turnOff: (failure) => {
      entry += 1;
      forget();
      publish({ ...OFF_STATE, failure: failure ?? null });
    },
    beginEntry: () => {
      entry += 1;

      if (state.failure !== null) {
        publish({ ...state, failure: null });
      }

      return entry;
    },
    isEntryCurrent: (candidate) => candidate === entry,
    reportStatus: (status) => {
      if (state.isOn && state.status !== status) {
        publish({ ...state, status });
      }
    },
    recordPose: (pose, canvasSize) => {
      latest = { ...pose, canvasSize };
      frameListeners.forEach((listener) => listener(pose, canvasSize));
    },
    onFrame: (listener) => {
      frameListeners.add(listener);

      return () => frameListeners.delete(listener);
    },
    readView: (): RoomView | null => {
      const isUsable = state.isOn && state.status !== "lost";

      return isUsable && latest !== null ? { ...latest, points: readPoints() } : null;
    },
    connectPoints: (read) => {
      readPoints = read;
    },
  };
}

export const roomStore = createRoomStore();
