import { describe, expect, test } from "bun:test";

import { requestMotionPermission } from "@/room/motion";
import type { RoomStore } from "@/room/schema/state";
import { createRoomStore } from "@/room/store";
import { enterRoom } from "@/room/use/enter";

import { createRecordingLogger } from "@tests/room/fakes";

const ignorePermission = (_isAllowed: boolean): void => {};

function createEntryHarness(store: RoomStore = createRoomStore()) {
  const { logger, events } = createRecordingLogger();
  const calls: string[] = [];
  const request = {
    store,
    releaseCamera: () => calls.push("release"),
    requestPermission: async () => true,
    logger,
  };

  return { calls, events, request, store };
}

describe("enterRoom", () => {
  test("releases the camera and turns room mode on when allowed", async () => {
    const { calls, request, store } = createEntryHarness();

    await enterRoom(request);

    expect(calls).toEqual(["release"]);
    expect(store.getState()).toEqual({ isOn: true, status: "loading", failure: null });
  });

  test("does not turn on when the camera is turned off while waiting", async () => {
    const { calls, request, store } = createEntryHarness();
    let resolvePermission: (isAllowed: boolean) => void = ignorePermission;

    request.requestPermission = () =>
      new Promise<boolean>((resolve) => {
        resolvePermission = resolve;
      });
    const pending = enterRoom(request);

    store.turnOff("denied");
    resolvePermission(true);
    await pending;

    expect(calls).toEqual([]);
    expect(store.getState().isOn).toBe(false);
  });

  test("does not turn on when the page leaves while waiting", async () => {
    const { calls, request, store } = createEntryHarness();
    let resolvePermission: (isAllowed: boolean) => void = ignorePermission;

    request.requestPermission = () =>
      new Promise<boolean>((resolve) => {
        resolvePermission = resolve;
      });
    const pending = enterRoom(request);

    store.turnOff();
    resolvePermission(true);
    await pending;

    expect(calls).toEqual([]);
    expect(store.getState().isOn).toBe(false);
  });

  test("turns a synchronous throw into the failed state", async () => {
    const { events, request, store } = createEntryHarness();

    request.requestPermission = () => {
      throw new Error("not a user gesture");
    };
    await enterRoom(request);

    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "failed" });
    expect(events).toEqual(["room.entry.failed"]);
  });

  test("clears an earlier failure when a new entry begins", () => {
    const store = createRoomStore();

    store.turnOff("denied");
    expect(store.getState().failure).toBe("denied");

    store.beginEntry();

    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: null });
  });

  test("turns a refusal into the denied state", async () => {
    const { calls, request, store } = createEntryHarness();

    request.requestPermission = async () => false;
    await enterRoom(request);

    expect(calls).toEqual([]);
    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "denied" });
  });

  test("turns a motion permission answer other than granted into denied", async () => {
    const { request, store } = createEntryHarness();
    FakeMotionEvent.requestPermission = async () => "default";
    request.requestPermission = () => requestMotionPermission([FakeMotionEvent], request.logger);

    await enterRoom(request);

    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "denied" });
  });

  test("turns a rejected motion permission into failed", async () => {
    const { events, request, store } = createEntryHarness();
    FakeMotionEvent.requestPermission = () => Promise.reject(new Error("not a user gesture"));
    request.requestPermission = () => requestMotionPermission([FakeMotionEvent], request.logger);

    await enterRoom(request);

    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "failed" });
    expect(events).toEqual(["room.motion.failed", "room.entry.failed"]);
  });

  test("turns a synchronous motion permission throw into failed", async () => {
    const { events, request, store } = createEntryHarness();
    FakeMotionEvent.requestPermission = () => {
      throw new Error("permission unavailable");
    };
    request.requestPermission = () => requestMotionPermission([FakeMotionEvent], request.logger);

    await enterRoom(request);

    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "failed" });
    expect(events).toEqual(["room.motion.failed", "room.entry.failed"]);
  });

  test("calls motion permission synchronously inside the tap", async () => {
    const { request, store } = createEntryHarness();
    let isCalled = false;
    FakeMotionEvent.requestPermission = () => {
      isCalled = true;

      return Promise.resolve("granted");
    };
    request.requestPermission = () => requestMotionPermission([FakeMotionEvent], request.logger);

    const pending = enterRoom(request);

    expect(isCalled).toBe(true);
    await pending;
    expect(store.getState().isOn).toBe(true);
  });
});

class FakeMotionEvent {
  readonly type = "devicemotion";
  static requestPermission: () => Promise<string> = async () => "granted";
}
