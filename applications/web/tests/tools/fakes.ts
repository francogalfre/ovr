import type { LiveToolCall, JsonObject } from "@ovr/contracts/live/contract";

import { createTaskStore } from "@/guide/store";
import type { SketchLookupRequest, ToolDependencies, Viewport } from "@/tools/schema";

import { createHarness } from "@tests/overlay/harness";

export const SQUARE_STROKES = [{ path: "M10 10 H90 V90 H10 Z", color: "white" }] as const;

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
    readViewport: () => LANDSCAPE_VIEWPORT,
    isMirrored: false,
    taskStore: createTaskStore(),
    waitForDrawingDeadline: () => new Promise(() => {}),
    ...overrides,
  };

  return { ...harness, dependencies, sketchRequests };
}
