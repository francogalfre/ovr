import { ASSUMED_VIEWING_DISTANCE_IN_METERS } from "@/room/limits";
import type { RoomPose, RoomVector, RoomView } from "@/room/schema/geometry";
import type { RoomFrameListener, RoomState, RoomStore } from "@/room/schema/state";
import type { PixelSize } from "@ovr/contracts/overlay/schema";

const OFF_STATE: RoomState = { isOn: false, status: "off", failure: null };

const readNoPoints = (): readonly RoomVector[] => [];

export function createRoomStore(): RoomStore {
  let state = OFF_STATE;
  let latest: (RoomPose & { canvasSize: PixelSize }) | null = null;
  let unitsPerMeter: number | null = null;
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
    unitsPerMeter = null;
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
    scaleFor: (distanceInUnits) => {
      unitsPerMeter ??= distanceInUnits / ASSUMED_VIEWING_DISTANCE_IN_METERS;

      return unitsPerMeter;
    },
  };
}

export const roomStore = createRoomStore();
