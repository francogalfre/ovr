import type { LiveToolCall, JsonObject } from "@ovr/contracts/live/contract";
import type { SketchAnswer } from "@ovr/contracts/sketch/schema";

import type { SketchLookupRequest, ToolDependencies } from "@/tools/schema";

import { createHarness } from "@tests/overlay/harness";

export const SQUARE_SKETCH: SketchAnswer = {
  strokes: [
    {
      points: [
        [0, 0],
        [1000, 1000],
      ],
      isClosed: true,
      isSmooth: false,
    },
  ],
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

      return SQUARE_SKETCH;
    },
    readFrameSize: () => ({ width: 1280, height: 720 }),
    isMirrored: false,
    ...overrides,
  };

  return { ...harness, dependencies, sketchRequests };
}
