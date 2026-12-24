import { describe, expect, test } from "bun:test";

import { drawDrawingScene } from "@ovr/drawing/overlay/scene";
import { createDrawingStore } from "@ovr/drawing/overlay/store";

import {
  createFakeDrawingSurface,
  createRingDrawing,
  createFakePath,
  TEST_PALETTE,
} from "@ovr/drawing/tests/overlay/fakes";

describe("drawDrawingScene", () => {
  test("draws over the canvas size when there is no video frame", () => {
    const surface = createFakeDrawingSurface();
    const context = Object.assign(surface, { setTransform: () => {}, clearRect: () => {} });
    const canvas: HTMLCanvasElement = Object.assign(Object.create(null), {
      clientWidth: 400,
      clientHeight: 200,
      width: 0,
      height: 0,
      getContext: () => context,
    });
    const videoElement: HTMLVideoElement = Object.assign(Object.create(null), {
      videoWidth: 0,
      videoHeight: 0,
    });
    const store = createDrawingStore(() => 0);
    store.addDrawing(createRingDrawing());

    drawDrawingScene({
      canvas,
      videoElement,
      entries: store.getDrawings(),
      isMirrored: false,
      devicePixelRatio: 1,
      nowInMilliseconds: 1000,
      prefersReducedMotion: true,
      palette: TEST_PALETTE,
      createPath: createFakePath,
      aimsById: new Map(),
    });

    expect(surface.arcs[0]).toMatchObject({ x: 200, y: 100 });
  });
});

describe("clearDrawings", () => {
  test("removes every drawing and notifies listeners once", () => {
    const store = createDrawingStore(() => 0);
    store.addDrawing(createRingDrawing());
    let notificationCount = 0;
    store.subscribe(() => {
      notificationCount += 1;
    });

    store.clearDrawings();
    store.clearDrawings();

    expect(store.getDrawings()).toEqual([]);
    expect(notificationCount).toBe(1);
  });
});
