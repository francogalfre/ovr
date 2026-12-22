import { describe, expect, test } from "bun:test";

import { retryWhenVisible, watchCameraTrack } from "@/camera/recover";
import { createCameraSelection, reduceCameraSelection } from "@/camera/selection";
import { openCameraPreview } from "@/camera/session";

import { createFakeCameraStream, createGrantingCameraDevices } from "@tests/camera/fakes";
import { createFakeCameraDocument } from "@tests/camera/media";

const FRONT = { facing: "user", deviceId: null, isExact: false } as const;

function createFakeWatchedTrack() {
  const listeners = new Map<string, () => void>();
  const track = {
    readyState: "live",
    muted: false,
    addEventListener: (eventName: string, listener: () => void) => {
      listeners.set(eventName, listener);
    },
    removeEventListener: (eventName: string) => {
      listeners.delete(eventName);
    },
    emit: (eventName: string) => listeners.get(eventName)?.(),
    countListeners: () => listeners.size,
  };

  return track;
}

function watchFakeTrack() {
  const track = createFakeWatchedTrack();
  const document = createFakeCameraDocument();
  const interruptions: boolean[] = [];
  const counts = { reopened: 0, givenUp: 0 };
  const clock = { now: 0 };
  const stop = watchCameraTrack({
    track,
    document,
    readTime: () => clock.now,
    reopen: () => {
      counts.reopened += 1;
    },
    giveUp: () => {
      counts.givenUp += 1;
    },
    reportInterruption: (isInterrupted) => interruptions.push(isInterrupted),
  });

  return { track, document, interruptions, counts, clock, stop };
}

describe("watchCameraTrack", () => {
  test("reopens an ended camera only once the page is visible", () => {
    const { track, document, counts, clock } = watchFakeTrack();

    clock.now = 60_000;
    document.setHidden(true);
    track.readyState = "ended";
    track.emit("ended");
    expect(counts.reopened).toBe(0);

    document.setHidden(false);
    document.setHidden(false);
    expect(counts.reopened).toBe(1);
  });

  test("gives up on a camera that ends right after it opened", () => {
    const { track, counts } = watchFakeTrack();

    track.readyState = "ended";
    track.emit("ended");

    expect(counts).toEqual({ reopened: 0, givenUp: 1 });
  });

  test("retries a failed camera when the user comes back", () => {
    const document = createFakeCameraDocument();
    let reopenedCount = 0;
    const stop = retryWhenVisible({ document, reopen: () => (reopenedCount += 1) });

    document.setHidden(true);
    expect(reopenedCount).toBe(0);
    document.setHidden(false);
    stop();
    document.setHidden(false);
    expect(reopenedCount).toBe(1);
  });

  test("reports mute as a temporary interruption and removes its listeners", () => {
    const { track, interruptions, stop } = watchFakeTrack();

    track.emit("mute");
    track.emit("unmute");
    stop();

    expect(interruptions).toEqual([false, true, false]);
    expect(track.countListeners()).toBe(0);
  });

  test("asks for the same camera again as a new choice", () => {
    const selection = createCameraSelection(FRONT);
    const reopened = reduceCameraSelection(selection, { type: "reopen" });

    expect(reopened.current).toEqual(FRONT);
    expect(reopened.current).not.toBe(selection.current);
  });
});

describe("changing the camera connection", () => {
  test("stops the old stream before asking for the next one", async () => {
    const stream = createFakeCameraStream();
    const mediaDevices = createGrantingCameraDevices(stream);
    const close = openCameraPreview({
      mediaDevices,
      choice: FRONT,
      showStream: () => {},
      reportStatus: () => {},
    });
    await Bun.sleep(0);

    close();

    expect(stream.tracks.every((track) => track.isStopped)).toBe(true);
    expect(mediaDevices.requestedConstraints).toHaveLength(1);
  });
});
