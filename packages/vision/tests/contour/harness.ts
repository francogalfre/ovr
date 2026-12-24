import type { BoxDrawing, Drawing, OutlineDrawing } from "@ovr/contracts/overlay/drawing";
import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";
import type { Coordinates } from "@ovr/contracts/point/schema";
import { createDrawingStore } from "@ovr/drawing/overlay/store";

import { createOutlineCorrection } from "@ovr/vision/contour/controller";
import type { CorrectionResult, OutlineCorrector, OutlineTarget } from "@ovr/vision/contour/schema";

import { createFakeScheduler } from "@ovr/vision/tests/tracking/fakes";

export const OUTLINE: OutlineDrawing = {
  id: "call-1-outline-1",
  kind: "outline",
  style: "normal",
  target: "mug",
  color: "blue",
  text: "Mug",
  points: [
    { x: 200, y: 200 },
    { x: 800, y: 200 },
    { x: 800, y: 800 },
    { x: 200, y: 800 },
  ],
};

export const DOUBTFUL_BOX: BoxDrawing = {
  id: "call-1-outline-1",
  kind: "box",
  style: "normal",
  target: "mug",
  color: "yellow",
  text: "Mug",
  box: { x: 200, y: 200, width: 600, height: 600 },
  canBecomeOutline: true,
};

export const NEW_OUTLINE: Coordinates[] = [
  [220, 220],
  [220, 780],
  [780, 780],
  [780, 220],
];

export const REFERENCE: ReferenceFrame = {
  width: 2,
  height: 1,
  pixels: Uint8Array.from([10, 20]),
};

export function createView(values: readonly number[]): ReferenceFrame {
  return { width: values.length, height: 1, pixels: Uint8Array.from(values) };
}

export async function flush(): Promise<void> {
  await Bun.sleep(0);
}

async function answerUnchanged(): Promise<CorrectionResult> {
  return { kind: "unchanged" };
}

export function createHarness(initial: Drawing | null = null) {
  const clock = { nowInMilliseconds: 0 };
  const drawingStore = createDrawingStore(() => clock.nowInMilliseconds);
  const scheduler = createFakeScheduler();
  const views = { current: createView([100, 100, 100]) };
  const capturedImages: string[] = [];
  const targets: OutlineTarget[] = [];
  let captureFrameCount = 0;
  let correct: OutlineCorrector = answerUnchanged;
  let correctionAvailable = true;
  const controller = createOutlineCorrection({
    drawingStore,
    correct: (image, target) => {
      capturedImages.push(image);
      targets.push(target);

      return correct(image, target);
    },
    isCorrectionAvailable: () => correctionAvailable,
    captureView: () => views.current,
    captureFrame: async () => {
      captureFrameCount += 1;

      return { image: "frame", reference: REFERENCE };
    },
    schedule: scheduler.schedule,
    nowInMilliseconds: () => clock.nowInMilliseconds,
  });

  if (initial !== null) {
    drawingStore.addDrawing(initial);
  }

  return {
    clock,
    drawingStore,
    scheduler,
    views,
    capturedImages,
    targets,
    controller,
    captureFrameCount: () => captureFrameCount,
    setCorrect: (nextCorrect: OutlineCorrector) => {
      correct = nextCorrect;
    },
    setCorrectionAvailable: (isAvailable: boolean) => {
      correctionAvailable = isAvailable;
    },
    async tick(nowInMilliseconds: number): Promise<void> {
      clock.nowInMilliseconds = nowInMilliseconds;
      scheduler.run();
      await flush();
    },
  };
}
