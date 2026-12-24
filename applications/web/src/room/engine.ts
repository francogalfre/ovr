// The only file that knows the engine. It implements RoomAdapter on the 8th Wall public API.
import type {
  Engine,
  EngineDependencies,
  EngineModule,
  EngineReality,
  EngineState,
} from "@/room/binding";
import {
  FAR_PLANE_IN_UNITS,
  NEAR_PLANE_IN_UNITS,
  HELD_CAMERA_HEIGHT_IN_METERS,
} from "@/room/limits";
import { readPose, readWorldPoints } from "@/room/reality";
import type { RoomAdapter, RoomListeners, RoomStartRequest } from "@/room/schema/camera";

const MODULE_NAME = "ovr";

const FAILED_STATUS = "failed";

const ASKING_STATUS = "requesting";

export function createEngineAdapter({ loadEngine }: EngineDependencies): RoomAdapter {
  const state: EngineState = {
    engine: null,
    generation: 0,
    reality: undefined,
    isResting: false,
  };

  return {
    start: async (request) => {
      const generation = ++state.generation;
      const engine = await loadEngine();

      if (generation === state.generation) {
        runEngine(engine, state, request);
      }
    },
    stop: () => stopEngine(state),
    rest: (isResting) => restEngine(state, isResting),
    readPoints: () => readWorldPoints(state.reality),
  };
}

function runEngine(engine: Engine, state: EngineState, request: RoomStartRequest): void {
  state.engine = engine;
  engine.XrController.configure({ enableWorldPoints: true });
  engine.addCameraPipelineModules([
    engine.GlTextureRenderer.pipelineModule(),
    engine.XrController.pipelineModule(),
    createListeningModule(engine, state, request.listeners),
  ]);
  engine.run({ canvas: request.canvas });
}

function createListeningModule(
  engine: Engine,
  state: EngineState,
  listeners: RoomListeners,
): EngineModule {
  return {
    name: MODULE_NAME,
    onCameraStatusChange: ({ status, stream }) => {
      if (status === ASKING_STATUS) {
        listeners.onAsking();
      }

      if (stream !== undefined) {
        listeners.onStream(stream);
      }

      if (status === FAILED_STATUS) {
        listeners.onFailure();
      }
    },
    onStart: ({ canvasWidth, canvasHeight }) => placeCamera(engine, canvasWidth, canvasHeight),
    onUpdate: ({ processCpuResult }) => publishReality(state, processCpuResult.reality, listeners),
    onException: () => listeners.onFailure(),
  };
}

function placeCamera(engine: Engine, widthInPixels: number, heightInPixels: number): void {
  engine.XrController.updateCameraProjectionMatrix({
    cam: {
      pixelRectWidth: widthInPixels,
      pixelRectHeight: heightInPixels,
      nearClipPlane: NEAR_PLANE_IN_UNITS,
      farClipPlane: FAR_PLANE_IN_UNITS,
    },
    origin: { x: 0, y: HELD_CAMERA_HEIGHT_IN_METERS, z: 0 },
    facing: { w: 1, x: 0, y: 0, z: 0 },
  });
}

function publishReality(
  state: EngineState,
  reality: EngineReality | undefined,
  listeners: RoomListeners,
): void {
  const read = readPose(reality);

  if (read === null) {
    return;
  }

  state.reality = reality;
  listeners.onPose(read.pose);
  listeners.onTracking(read.isTracking);
}

function restEngine(state: EngineState, isResting: boolean): void {
  if (state.engine === null || state.isResting === isResting) {
    return;
  }

  state.isResting = isResting;

  if (isResting) {
    state.engine.pause();
    return;
  }

  state.engine.resume();
}

function stopEngine(state: EngineState): void {
  state.generation += 1;
  state.isResting = false;
  state.reality = undefined;

  const { engine } = state;

  state.engine = null;
  engine?.stop();
  engine?.clearCameraPipelineModules();
}
