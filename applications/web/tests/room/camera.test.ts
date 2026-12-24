import { describe, expect, test } from "bun:test";

import { openRoomCamera } from "@/room/camera";
import type { RoomCameraRequest } from "@/room/schema/camera";
import type { RoomStore } from "@/room/schema/state";
import { createRoomStore } from "@/room/store";

import {
  createFakeRoomAdapter,
  createFakeRoomStream,
  createFakeTimers,
  createRecordingLogger,
  type FakeRoomStream,
} from "@tests/room/fakes";

function createCanvas(): HTMLCanvasElement {
  return Object.create(null);
}

function createCameraHarness(store: RoomStore = createRoomStore()) {
  store.turnOn();
  const adapter = createFakeRoomAdapter();
  const shown: FakeRoomStream[] = [];
  const statuses: string[] = [];
  const { logger, events } = createRecordingLogger();
  const timers = createFakeTimers();
  const request: RoomCameraRequest<FakeRoomStream> = {
    adapter,
    store,
    canvas: createCanvas(),
    readTime: () => 0,
    showStream: (stream) => shown.push(stream),
    reportStatus: (status) => statuses.push(status),
    fail: (failure) => store.turnOff(failure),
    timers,
    logger,
  };
  const close = openRoomCamera(request);

  return { adapter, close, events, shown, statuses, store, timers };
}

describe("openRoomCamera", () => {
  test("stops the engine before stopping its stream tracks on close", () => {
    const { adapter, close } = createCameraHarness();
    const stream = createFakeRoomStream();
    const [track] = stream.tracks;
    const order: string[] = [];

    adapter.listeners()?.onStream(stream);
    adapter.stop = () => {
      order.push("adapter");
    };

    if (track !== undefined) {
      const stopTrack = track.stop;

      track.stop = () => {
        order.push("track");
        stopTrack();
      };
    }

    close();

    expect(order).toEqual(["adapter", "track"]);
    expect(stream.tracks.every((candidate) => candidate.isStopped)).toBe(true);
  });

  test("stops every track and turns room mode off on failure", () => {
    const { adapter, events, shown, store } = createCameraHarness();
    const stream = createFakeRoomStream();

    adapter.listeners()?.onStream(stream);
    adapter.listeners()?.onFailure();

    expect(adapter.calls).toContain("stop");
    expect(stream.tracks.every((track) => track.isStopped)).toBe(true);
    expect(store.getState().failure).toBe("interrupted");
    expect(events).toContain("room.camera.failed");
    expect(shown).toEqual([stream]);
  });

  test("stops the stream when the engine video track ends", () => {
    const { adapter, store } = createCameraHarness();
    const stream = createFakeRoomStream();

    adapter.listeners()?.onStream(stream);
    const track = stream.tracks[0];

    track?.endedListeners.forEach((listener) => listener());

    expect(track?.isStopped).toBe(true);
    expect(store.getState()).toEqual({
      isOn: false,
      status: "off",
      failure: "interrupted",
      run: 1,
    });
  });

  test("ignores late stream, pose, tracking and failure events after close", () => {
    const { adapter, close, events, shown, statuses, store } = createCameraHarness();
    const listeners = adapter.listeners();

    close();
    const lateStream = createFakeRoomStream();

    listeners?.onStream(lateStream);
    listeners?.onPose({
      position: [1, 2, 3],
      rotation: [0, 0, 0, 1],
      projection: [3, 0, 0, 0, 0, 4, 0, 0],
    });
    listeners?.onTracking(false);
    listeners?.onTracking(true);
    listeners?.onFailure();

    expect(shown).toEqual([]);
    expect(lateStream.tracks.every((track) => track.isStopped)).toBe(true);
    expect(store.getState()).toEqual({ isOn: true, status: "loading", failure: null, run: 1 });
    expect(store.readView()).toBeNull();
    expect(statuses).toEqual(["starting"]);
    expect(events).toEqual([]);
  });

  test("logs a failed start and turns room mode off", async () => {
    const { adapter, events, store } = createCameraHarness();

    adapter.rejectStart(new Error("no engine"));
    await Bun.sleep(0);

    expect(store.getState()).toEqual({ isOn: false, status: "off", failure: "failed", run: 1 });
    expect(events).toEqual(["room.camera.failed"]);
  });

  test("gives up when the engine asks for no camera in time", () => {
    const { adapter, store, timers } = createCameraHarness();

    timers.run();

    expect(store.getState().failure).toBe("failed");
    expect(adapter.calls).toEqual(["stop"]);
  });

  test("waits for the user once the camera is being asked", () => {
    const { adapter, store, timers } = createCameraHarness();

    adapter.listeners()?.onAsking();
    timers.run();

    expect(store.getState().isOn).toBe(true);
    expect(timers.count()).toBe(0);
  });

  test("reports an engine failure after the stream as an interruption", () => {
    const { adapter, store } = createCameraHarness();

    adapter.listeners()?.onStream(createFakeRoomStream());
    adapter.listeners()?.onFailure();

    expect(store.getState().failure).toBe("interrupted");
  });
});
