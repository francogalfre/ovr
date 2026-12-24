import { describe, expect, test } from "bun:test";

import type { OutlineDrawing } from "@ovr/contracts/overlay/drawing";

import {
  DRAWING_FADE_OUT_IN_MILLISECONDS,
  DRAWING_LIFETIME_IN_MILLISECONDS,
} from "@ovr/drawing/overlay/limits";
import { createDrawingStore } from "@ovr/drawing/overlay/store";

import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";

describe("drawing store", () => {
  test("adds a drawing with an eight second expiration and notifies subscribers", () => {
    let nowInMilliseconds = 1000;
    const store = createDrawingStore(() => nowInMilliseconds);
    let notificationCount = 0;

    store.subscribe(() => {
      notificationCount += 1;
    });
    store.addDrawing(createRingDrawing());

    const drawings = store.getDrawings();

    expect(drawings).toHaveLength(1);
    expect(drawings[0]?.createdAtInMilliseconds).toBe(1000);
    expect(drawings[0]?.expiresAtInMilliseconds).toBe(1000 + DRAWING_LIFETIME_IN_MILLISECONDS);
    expect(drawings[0]?.isVisible).toBe(true);
    expect(notificationCount).toBe(1);
  });

  test("keeps a drawing alive when the guide keeps it", () => {
    const store = createDrawingStore(() => 0);

    store.addDrawing(createRingDrawing());
    store.keepDrawing("ring-1");

    expect(store.getDrawings()[0]?.expiresAtInMilliseconds).toBeNull();

    store.removeExpiredDrawings(DRAWING_LIFETIME_IN_MILLISECONDS * 100);

    expect(store.getDrawings()).toHaveLength(1);
  });

  test("removes a drawing after the fade following its expiration", () => {
    const store = createDrawingStore(() => 0);

    store.addDrawing(createRingDrawing());
    store.removeExpiredDrawings(
      DRAWING_LIFETIME_IN_MILLISECONDS + DRAWING_FADE_OUT_IN_MILLISECONDS - 1,
    );

    expect(store.getDrawings()).toHaveLength(1);

    store.removeExpiredDrawings(
      DRAWING_LIFETIME_IN_MILLISECONDS + DRAWING_FADE_OUT_IN_MILLISECONDS,
    );

    expect(store.getDrawings()).toHaveLength(0);
  });

  test("hides and updates a drawing while preserving its lifetime", () => {
    const store = createDrawingStore(() => 0);

    store.addDrawing(createRingDrawing());
    store.hideDrawing("ring-1");

    expect(store.getDrawings()[0]?.isVisible).toBe(false);

    const movedDrawing = { ...createRingDrawing(), center: { x: 400, y: 400 } };

    store.updateDrawing(movedDrawing);

    expect(store.getDrawings()[0]?.isVisible).toBe(true);
    expect(store.getDrawings()[0]?.drawing).toEqual(movedDrawing);
    expect(store.getDrawings()[0]?.expiresAtInMilliseconds).toBe(DRAWING_LIFETIME_IN_MILLISECONDS);
  });

  test("removes a drawing explicitly", () => {
    const store = createDrawingStore(() => 0);

    store.addDrawing(createRingDrawing());
    store.removeDrawing("ring-1");

    expect(store.getDrawings()).toHaveLength(0);
  });

  test("morphs an outline replaced under the same id and keeps its lifetime and ink", () => {
    let nowInMilliseconds = 100;
    const store = createDrawingStore(() => nowInMilliseconds);
    const oldOutline: OutlineDrawing = {
      id: "outline-1",
      kind: "outline",
      style: "normal",
      target: "mug",
      points: [
        { x: 200, y: 200 },
        { x: 400, y: 200 },
        { x: 400, y: 400 },
      ],
    };
    const newOutline: OutlineDrawing = {
      ...oldOutline,
      points: [
        { x: 220, y: 220 },
        { x: 420, y: 220 },
        { x: 420, y: 420 },
      ],
    };

    store.addDrawing(oldOutline);
    store.recolorDrawing(oldOutline.id, "blue");
    nowInMilliseconds = 200;
    store.addDrawing({ ...newOutline, color: "blue" });

    const entry = store.getDrawings()[0];

    expect(entry?.drawing).toEqual({ ...newOutline, color: "blue" });
    expect(entry?.createdAtInMilliseconds).toBe(100);
    expect(entry?.morph).toEqual({
      points: oldOutline.points,
      startedAtInMilliseconds: 200,
    });

    nowInMilliseconds = 250;
    store.updateDrawing({
      ...newOutline,
      color: "blue",
      points: [
        { x: 230, y: 230 },
        { x: 430, y: 230 },
        { x: 430, y: 430 },
      ],
    });

    expect(store.getDrawings()[0]?.morph?.startedAtInMilliseconds).toBe(200);
  });

  test("does not start a morph when tracking only moves an outline", () => {
    const store = createDrawingStore(() => 0);
    const outline: OutlineDrawing = {
      id: "outline-1",
      kind: "outline",
      style: "normal",
      target: "mug",
      points: [{ x: 100, y: 100 }],
    };

    store.addDrawing(outline);
    store.updateDrawing({ ...outline, points: [{ x: 150, y: 150 }] });

    expect(store.getDrawings()[0]?.morph).toBeUndefined();
  });
});
