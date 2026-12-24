import { createObservability } from "@ovr/observability/logger";
import type { RoomPose, RoomVector } from "@ovr/drawing/room/geometry";

import type { Engine, EngineModule, EngineReality } from "@/room/binding";
import type { RoomAdapter, RoomListeners, RoomStream, RoomTrack } from "@/room/schema/camera";
import { createRoomStore } from "@/room/store";
import type { RoomStore } from "@/room/schema/state";

export const CANVAS_SIZE = { width: 390, height: 844 };

export const LOOKING_DOWN_POSE: RoomPose = {
  position: [0, 1.4, 0],
  rotation: [-0.3826834, 0, 0, 0.9238795],
  projection: [3.2, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, -1, -1, 0, 0, -0.02, 0],
};

export const TABLE_POINTS: readonly RoomVector[] = Array.from({ length: 40 }, (_entry, index) => [
  ((index % 8) - 3.5) * 0.2,
  0.7,
  -0.6 - Math.floor(index / 8) * 0.25,
]);

export function createReadyRoom(): RoomStore {
  const room = createRoomStore();

  room.turnOn();
  room.connectPoints(() => TABLE_POINTS);
  room.recordPose(LOOKING_DOWN_POSE, CANVAS_SIZE);
  room.reportStatus("ready");

  return room;
}

function createModule(name: string): EngineModule {
  return { name };
}

export function createFakeEngine() {
  const calls: string[] = [];
  let modules: EngineModule[] = [];
  const engine: Engine = {
    XrController: {
      configure: () => calls.push("configure"),
      pipelineModule: () => createModule("controller"),
      updateCameraProjectionMatrix: () => calls.push("place"),
    },
    GlTextureRenderer: { pipelineModule: () => createModule("renderer") },
    addCameraPipelineModules: (added) => {
      modules = added;
    },
    clearCameraPipelineModules: () => calls.push("clear"),
    run: () => calls.push("run"),
    stop: () => calls.push("stop"),
    pause: () => calls.push("pause"),
    resume: () => calls.push("resume"),
  };
  const update = (reality: EngineReality): void => {
    modules.forEach((added) => added.onUpdate?.({ processCpuResult: { reality } }));
  };

  return {
    engine,
    calls,
    update,
    failCamera: () => {
      modules.forEach((added) => added.onCameraStatusChange?.({ status: "failed" }));
    },
  };
}

export type FakeRoomTrack = RoomTrack & {
  isStopped: boolean;
  endedListeners: (() => void)[];
};

export type FakeRoomStream = RoomStream & {
  tracks: FakeRoomTrack[];
};

export type FakeRoomAdapter = RoomAdapter<FakeRoomStream> & {
  calls: string[];
  listeners: () => RoomListeners<FakeRoomStream> | null;
  rejectStart: (error: Error) => void;
};

export function createFakeRoomStream(): FakeRoomStream {
  const track: FakeRoomTrack = {
    isStopped: false,
    endedListeners: [],
    stop: () => {
      track.isStopped = true;
    },
    addEventListener: (_eventName, listener) => {
      track.endedListeners.push(listener);
    },
    removeEventListener: (_eventName, listener) => {
      track.endedListeners = track.endedListeners.filter((candidate) => candidate !== listener);
    },
  };

  return {
    tracks: [track],
    getTracks: () => [track],
    getVideoTracks: () => [track],
  };
}

const ignoreStartError = (_error: Error): void => {};

export function createFakeRoomAdapter(): FakeRoomAdapter {
  const calls: string[] = [];
  let listeners: RoomListeners<FakeRoomStream> | null = null;
  let reject: (error: Error) => void = ignoreStartError;

  return {
    calls,
    listeners: () => listeners,
    rejectStart: (error) => {
      reject(error);
    },
    start: (request) => {
      listeners = request.listeners;
      return new Promise<void>((_resolve, rejectStart) => {
        reject = rejectStart;
      });
    },
    stop: () => {
      calls.push("stop");
    },
    rest: (isResting) => {
      calls.push(isResting ? "rest" : "wake");
    },
    readPoints: () => [],
  };
}

export function createRecordingLogger() {
  const events: string[] = [];
  const observability = createObservability({
    isEnabled: true,
    isTextEnabled: false,
    sinks: [
      {
        write: (record) => {
          if (record.kind === "log") {
            events.push(record.event);
          }
        },
      },
    ],
  });

  return { logger: observability.logger("room"), events };
}

export function createFakeTimers() {
  const scheduled = new Map<number, () => void>();
  let count = 0;

  return {
    scheduleTimeout: (callback: () => void) => {
      count += 1;
      scheduled.set(count, callback);

      return count;
    },
    cancelTimeout: (timerId: number) => {
      scheduled.delete(timerId);
    },
    run: () => {
      [...scheduled.values()].forEach((callback) => callback());
      scheduled.clear();
    },
    count: () => scheduled.size,
  };
}
