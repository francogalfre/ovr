import { describe, expect, test } from "bun:test";

import { createDrawingStore } from "@ovr/drawing/overlay/store";
import { createRingDrawing } from "@ovr/drawing/tests/overlay/fakes";
import { dropCameraDrawings } from "@ovr/copilot/session/drop";
import { guardDrawingStore } from "@ovr/copilot/session/guard";

describe("guardDrawingStore", () => {
  test("writes while the session is current and stops afterwards", () => {
    const store = createDrawingStore(() => 0);
    let isCurrent = true;
    const guarded = guardDrawingStore(
      store,
      () => isCurrent,
      () => true,
    );
    guarded.addDrawing(createRingDrawing());
    isCurrent = false;

    guarded.clearDrawings();
    guarded.addDrawing({ ...createRingDrawing(), id: "late" });

    expect(store.getDrawings().map((entry) => entry.drawing.id)).toEqual(["ring-1"]);
  });

  test("drops marks made on a camera that is no longer showing", () => {
    const store = createDrawingStore(() => 0);
    const guarded = guardDrawingStore(
      store,
      () => true,
      () => false,
    );

    guarded.addDrawing(createRingDrawing());

    expect(store.getDrawings()).toEqual([]);
  });
});

describe("dropCameraDrawings", () => {
  test("removes marks tied to the camera image", () => {
    const store = createDrawingStore(() => 0);
    store.addDrawing(createRingDrawing());

    dropCameraDrawings(store);

    expect(store.getDrawings()).toEqual([]);
  });
});
