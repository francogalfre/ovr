import { describe, expect, test } from "bun:test";

import { loadRoomPreview } from "@/room/load";
import { createRoomStore } from "@/room/store";

import { createRecordingLogger } from "@tests/room/fakes";

function FakePreview() {
  return null;
}

describe("loadRoomPreview", () => {
  test("turns the failed state on a failed chunk download and retries on the next tap", async () => {
    const store = createRoomStore();
    const { events, logger } = createRecordingLogger();
    let attempts = 0;
    const load = async () => {
      attempts += 1;

      if (attempts === 1) {
        throw new Error("chunk failed");
      }

      return { RoomPreview: FakePreview };
    };

    store.turnOn();
    expect(await loadRoomPreview({ load, fail: store.turnOff, logger })).toBeNull();
    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "failed", run: 1 });
    expect(events).toEqual(["room.preview.failed"]);

    store.turnOn();
    expect(await loadRoomPreview({ load, fail: store.turnOff, logger })).toBe(FakePreview);
    expect(store.getState()).toEqual({ isOn: true, status: "loading", failure: null, run: 2 });
    expect(attempts).toBe(2);
  });
});
