import { describe, expect, test } from "bun:test";

import { createDrawingStore } from "@/overlay/store";
import { guardDrawingStore } from "@/session/guard";

import { createRingDrawing } from "@tests/overlay/fakes";

describe("guardDrawingStore", () => {
  test("writes while the session is current and stops afterwards", () => {
    const store = createDrawingStore(() => 0);
    let isCurrent = true;
    const guarded = guardDrawingStore(store, () => isCurrent);
    guarded.addDrawing(createRingDrawing());
    isCurrent = false;

    guarded.clearDrawings();
    guarded.addDrawing({ ...createRingDrawing(), id: "late" });

    expect(store.getDrawings().map((entry) => entry.drawing.id)).toEqual(["ring-1"]);
  });
});
