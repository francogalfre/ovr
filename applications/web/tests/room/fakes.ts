import type { Engine, EngineModule, EngineReality } from "@/room/binding";
import { createRoomStore } from "@/room/store";
import type { RoomPose, RoomVector } from "@/room/schema/geometry";
import type { RoomStore } from "@/room/schema/state";

export const CANVAS_SIZE = { width: 390, height: 844 };

export const LOOKING_DOWN_POSE: RoomPose = {
  position: [0, 1.4, 0],
  rotation: [-0.3826834, 0, 0, 0.9238795],
  projection: [3.2, 0, 0, 0, 0, 1.5, 0, 0, 0, 0, -1, -1, 0, 0, -0.02, 0],
};

export const TABLE_POINTS: readonly RoomVector[] = Array.from({ length: 40 }, (_entry, index) => [
  ((index % 8) - 3.5) * 0.2,
  0,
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
