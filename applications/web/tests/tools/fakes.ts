import { createRoomStore } from "@/room/store";
import { Group } from "three";

import type { LiveToolCall, JsonObject } from "@ovr/contracts/live/contract";
import type { Piece } from "@ovr/contracts/object/scene";

import { createSearchStore } from "@/find/store";
import { createSceneQueue } from "@/solid/queue";
import { createSolidStore } from "@/solid/store";
import { createTaskStore } from "@/guide/store";
import type { SketchLookupRequest, ToolDependencies, Viewport } from "@/tools/schema";

import { createHarness } from "@tests/overlay/harness";

export const SQUARE_STROKES = [{ path: "M10 10 H90 V90 H10 Z", color: "white" }] as const;

export const BOX_PIECE: Extract<Piece, { solid: "box" }> = {
  solid: "box",
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  size: [10, 10, 10],
  color: "gray",
  material: "plastic",
  copies: [],
};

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
    room: createRoomStore(),
    readHeldKeys: () => [],
    drawingDeadlineInMilliseconds: 60_000,
    ...overrides,
  };

  return { ...harness, dependencies, sketchRequests };
}
