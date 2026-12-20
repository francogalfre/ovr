import { describe, expect, test } from "bun:test";

import { createCameraFrames } from "@ovr/gemini/live/video/frames";
import type { CameraFrames, FrameSource } from "@ovr/gemini/live/video/schema";

import { createFakeTrack } from "@tests/live/track";

type FakeFrameSource = FrameSource & {
  isStopped: boolean;
  captureCount: number;
};

function createHarness() {
  const frames: string[] = [];
  const scheduled: { callback: () => void; interval: number }[] = [];
  const cancelled: number[] = [];
  const sources: FakeFrameSource[] = [];
  let handle = 0;

  return {
    frames,
    scheduled,
    cancelled,
    sources,
    callbacks: {
      onFrame(frame: string) {
        frames.push(frame);
      },
    },
    environment: {
      createSource(track: MediaStreamTrack) {
        const source: FakeFrameSource = {
          isStopped: false,
          captureCount: 0,
          captureJpegBase64() {
            source.captureCount += 1;

            return `frame-${track.kind}-${source.captureCount}`;
          },
          stop() {
            source.isStopped = true;
          },
        };
        sources.push(source);

        return source;
      },
      schedule(callback: () => void, interval: number) {
        handle += 1;
        scheduled.push({ callback, interval });

        return handle;
      },
      cancel(cancelHandle: number) {
        cancelled.push(cancelHandle);
      },
    },
  };
}

describe("createCameraFrames", () => {
  test("sends one JPEG frame per second from the camera track", () => {
    const harness = createHarness();
    const camera = createFakeTrack("video");
    const frames: CameraFrames = createCameraFrames(harness.environment, harness.callbacks);

    frames.setTrack(camera);

    expect(harness.frames).toEqual(["frame-video-1"]);
    expect(harness.scheduled).toHaveLength(1);
    expect(harness.scheduled[0]?.interval).toBe(1000);

    harness.scheduled[0]?.callback();

    expect(harness.frames).toEqual(["frame-video-1", "frame-video-2"]);
  });

  test("stops the source and timer when the camera is removed", () => {
    const harness = createHarness();
    const frames = createCameraFrames(harness.environment, harness.callbacks);

    frames.setTrack(createFakeTrack("video"));
    frames.setTrack(null);

    expect(harness.sources[0]?.isStopped).toBe(true);
    expect(harness.cancelled).toEqual([1]);
    expect(harness.scheduled[0]?.interval).toBe(1000);
  });

  test("stops the source when closed", () => {
    const harness = createHarness();
    const frames = createCameraFrames(harness.environment, harness.callbacks);

    frames.setTrack(createFakeTrack("video"));
    frames.close();

    expect(harness.sources[0]?.isStopped).toBe(true);
    expect(harness.cancelled).toEqual([1]);
  });
});
