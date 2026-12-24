import type { DrawingStore } from "@ovr/contracts/overlay/drawing";
import type { Box, PointFound } from "@ovr/contracts/point/schema";

import type {
  OverlayCapture,
  OverlayPointLookup,
  OverlayPointRequest,
  OverlayToolDependencies,
} from "@ovr/drawing/overlay/schema";
import { createDrawingStore } from "@ovr/drawing/overlay/store";

import { API_KEY } from "@ovr/drawing/tests/point/fakes";

export const DEFAULT_IMAGE_BYTES = [1, 2, 3];

export const DEFAULT_IMAGE_BASE64 = "AQID";

export function pointFound(label: string, y: number, x: number, box?: Box): PointFound {
  const found: PointFound = { label, point: [y, x], confidence: 1 };

  if (box !== undefined) {
    return { ...found, box };
  }

  return found;
}

type HarnessOptions = {
  found?: PointFound[];
  imageBytes?: number[];
};

export type OverlayTestHarness = {
  drawingStore: DrawingStore;
  capturedWidths: number[];
  pointRequests: OverlayPointRequest[];
  dependencies: OverlayToolDependencies;
};

export function createHarness(options: HarnessOptions = {}): OverlayTestHarness {
  const drawingStore = createDrawingStore(() => 0);
  const capturedWidths: number[] = [];
  const pointRequests: OverlayPointRequest[] = [];
  const imageBytes = options.imageBytes ?? DEFAULT_IMAGE_BYTES;
  const found = options.found ?? [];
  const capture: OverlayCapture = async (widthInPixels) => {
    capturedWidths.push(widthInPixels);
    return new Blob([new Uint8Array(imageBytes)], { type: "image/jpeg" });
  };
  const findPoints: OverlayPointLookup = async (request) => {
    pointRequests.push(request);
    return { found };
  };

  return {
    drawingStore,
    capturedWidths,
    pointRequests,
    dependencies: { provider: "gemini", apiKey: API_KEY, drawingStore, capture, findPoints },
  };
}
