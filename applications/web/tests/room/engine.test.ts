import { describe, expect, test } from "bun:test";

import { createEngineAdapter } from "@/room/engine";
import type { RoomListeners } from "@/room/schema/camera";

import { createFakeEngine } from "@tests/room/fakes";

const REALITY = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  intrinsics: Array.from({ length: 16 }, () => 1),
  trackingStatus: "NORMAL",
  worldPoints: [{ position: { x: 1, y: 0, z: -1 } }],
};

function createCanvas(): HTMLCanvasElement {
  return Object.create(null);
}

function createListeners(events: string[]): RoomListeners {
  return {
    onStream: () => events.push("stream"),
    onAsking: () => events.push("asking"),
    onPose: (pose) => events.push(`pose ${pose.position.join(",")}`),
    onTracking: (isTracking) => events.push(isTracking ? "tracking" : "lost"),
    onFailure: () => events.push("failure"),
  };
}

async function startAdapter() {
  const fake = createFakeEngine();
  const events: string[] = [];
  const adapter = createEngineAdapter({ loadEngine: async () => fake.engine });

  await adapter.start({ canvas: createCanvas(), listeners: createListeners(events) });

  return { fake, events, adapter };
}

describe("createEngineAdapter", () => {
  test("runs the engine and reports pose, lost and recovered tracking", async () => {
    const { fake, events, adapter } = await startAdapter();

    fake.update(REALITY);
    fake.update({ ...REALITY, trackingStatus: "LIMITED" });
    fake.update(REALITY);

    expect(fake.calls).toEqual(["configure", "run"]);
    expect(events).toEqual([
      "pose 1,2,3",
      "tracking",
      "pose 1,2,3",
      "lost",
      "pose 1,2,3",
      "tracking",
    ]);
    expect(adapter.readPoints()).toEqual([[1, 0, -1]]);
  });

  test("ignores world points with zero confidence", async () => {
    const { fake, adapter } = await startAdapter();

    fake.update({
      ...REALITY,
      worldPoints: [
        { position: { x: 4, y: 5, z: 6 }, confidence: 0 },
        { position: { x: 1, y: 0, z: -1 }, confidence: 0.8 },
      ],
    });

    expect(adapter.readPoints()).toEqual([[1, 0, -1]]);
  });

  test("pauses while resting and resumes once", async () => {
    const { fake, adapter } = await startAdapter();

    adapter.rest(true);
    adapter.rest(true);
    adapter.rest(false);

    expect(fake.calls.slice(2)).toEqual(["pause", "resume"]);
  });

  test("reports a camera that fails", async () => {
    const { fake, events } = await startAdapter();

    fake.failCamera();

    expect(events).toEqual(["failure"]);
  });

  test("stops the engine and forgets its points", async () => {
    const { fake, adapter } = await startAdapter();

    fake.update(REALITY);
    adapter.stop();

    expect(fake.calls.slice(-2)).toEqual(["stop", "clear"]);
    expect(adapter.readPoints()).toEqual([]);
  });

  test("never runs an engine that was stopped while loading", async () => {
    const fake = createFakeEngine();
    const adapter = createEngineAdapter({ loadEngine: async () => fake.engine });
    const started = adapter.start({ canvas: createCanvas(), listeners: createListeners([]) });

    adapter.stop();
    await started;

    expect(fake.calls).toEqual([]);
  });
});
