import { Group } from "three";

import type { SketchLookupRequest } from "@ovr/drawing/sketch/schema";
import type { Viewport } from "@ovr/drawing/screen/schema";
import type { LiveToolCall, JsonObject } from "@ovr/contracts/live/contract";
import { createHandsStore } from "@ovr/drawing/hands/store";
import { createSceneQueue } from "@ovr/drawing/solid/queue";
import { BOX_PIECE } from "@ovr/drawing/tests/solid/fakes";
import { SQUARE_STROKES } from "@ovr/drawing/tests/screen/fakes";
import { createSolidStore } from "@ovr/drawing/solid/store";
import { createHarness } from "@ovr/drawing/tests/overlay/harness";
import { createSearchStore } from "@ovr/copilot/find/store";
import { createTaskStore } from "@ovr/copilot/guide/store";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";

const CAMERA_SOURCE = new Blob();

export const LANDSCAPE_VIEWPORT: Viewport = {
  videoSize: { width: 1280, height: 720 },
  displaySize: { width: 1280, height: 720 },
};

export function createToolCall(name: string, argumentsObject: JsonObject): LiveToolCall {
  return { callId: "call-1", name, arguments: argumentsObject };
}

export function createToolHarness(overrides: Partial<ToolDependencies> = {}) {
  const harness = createHarness();
  const sketchRequests: SketchLookupRequest[] = [];
  const dependencies: ToolDependencies = {
    ...harness.dependencies,
    findSketch: async (request) => {
      sketchRequests.push(request);

      return { drawings: request.drawings.map(() => SQUARE_STROKES) };
    },
    checkStep: async () => ({ decision: "pass", explanation: "Done" }),
    readPhoto: async () => ({ outcome: "refused", reason: "unused", advice: "" }),
    language: "es-AR",
    isCurrentSession: () => true,
    isSameCamera: () => true,
    isCameraLive: () => true,
    readCameraSource: () => CAMERA_SOURCE,
    readViewport: () => LANDSCAPE_VIEWPORT,
    findScene: async () => [BOX_PIECE],
    checkSolidSupport: () => {},
    buildSolid: async () => new Group(),
    solidStore: createSolidStore(),
    handsStore: createHandsStore(),
    objectDeadlineInMilliseconds: 60_000,
    solidClock: { now: () => performance.now(), wait: (milliseconds) => Bun.sleep(milliseconds) },
    sceneQueue: createSceneQueue(2),
    showNotice: () => {},
    isMirrored: false,
    taskStore: createTaskStore(),
    searchStore: createSearchStore(),
    searchClock: { now: () => 0, wait: async () => {} },
    isPageHidden: () => false,
    memoryStore: { remember: async () => "session" },
    room: {
      getState: () => ({ isOn: false, status: "off", failure: null, run: 0 }),
      readView: () => null,
    },
    answerObject: async () => ({ error: "unused" }),
    answerRoom: async () => ({ error: "unused" }),
    placeRoomSketches: async () => [],
    readHeldKeys: () => [],
    drawingDeadlineInMilliseconds: 60_000,
    ...overrides,
  };

  return { ...harness, dependencies, sketchRequests };
}
