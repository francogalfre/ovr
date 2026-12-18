import { describe, expect, test } from "bun:test";

import { CAMERA_IDLE_SECONDS } from "@/camera/limits";
import { shareCameraVideo } from "@/camera/video";

import {
  createFakeCameraDocument,
  createFakeCameraTimers,
  createFakeVideoTrack,
} from "@tests/camera/media";
import type { FakeVideoTrack } from "@tests/camera/media";

const CAMERA_IDLE_IN_MILLISECONDS = CAMERA_IDLE_SECONDS * 1000;

describe("shareCameraVideo", () => {
  test("exposes the camera track while the tab is visible", () => {
    const track = createFakeVideoTrack();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    shareCameraVideo({
      track,
      document: createFakeCameraDocument(),
      timers: createFakeCameraTimers(),
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    expect(reportedTracks).toEqual([track]);
  });

  test("stops sharing while the tab is hidden and shares again when visible", () => {
    const track = createFakeVideoTrack();
    const document = createFakeCameraDocument();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    shareCameraVideo({
      track,
      document,
      timers: createFakeCameraTimers(),
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    document.setHidden(true);
    document.setHidden(false);

    expect(reportedTracks).toEqual([track, null, track]);
  });

  test("stops sharing when the user turns the camera off and shares again when turned on", () => {
    const track = createFakeVideoTrack();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    const controls = shareCameraVideo({
      track,
      document: createFakeCameraDocument(),
      timers: createFakeCameraTimers(),
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    controls.setCameraEnabled(false);
    controls.setCameraEnabled(true);

    expect(reportedTracks).toEqual([track, null, track]);
  });

  test("stops sharing after the idle time without a question", () => {
    const track = createFakeVideoTrack();
    const timers = createFakeCameraTimers();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    shareCameraVideo({
      track,
      document: createFakeCameraDocument(),
      timers,
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS - 1);

    expect(reportedTracks).toEqual([track]);

    timers.advanceBy(1);

    expect(reportedTracks).toEqual([track, null]);
  });

  test("keeps sharing when a question arrives before the idle time", () => {
    const track = createFakeVideoTrack();
    const timers = createFakeCameraTimers();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    const controls = shareCameraVideo({
      track,
      document: createFakeCameraDocument(),
      timers,
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS - 1);
    controls.recordQuestion();
    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS - 1);

    expect(reportedTracks).toEqual([track]);

    timers.advanceBy(1);

    expect(reportedTracks).toEqual([track, null]);
  });

  test("shares again when a question arrives after the idle time", () => {
    const track = createFakeVideoTrack();
    const timers = createFakeCameraTimers();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    const controls = shareCameraVideo({
      track,
      document: createFakeCameraDocument(),
      timers,
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS);
    controls.recordQuestion();

    expect(reportedTracks).toEqual([track, null, track]);
  });

  test("shares again when the tab becomes visible after the idle time", () => {
    const track = createFakeVideoTrack();
    const document = createFakeCameraDocument();
    const timers = createFakeCameraTimers();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    shareCameraVideo({
      track,
      document,
      timers,
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    document.setHidden(true);
    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS);
    document.setHidden(false);

    expect(reportedTracks).toEqual([track, null, track]);
  });

  test("releases the timer and listener on close", () => {
    const track = createFakeVideoTrack();
    const document = createFakeCameraDocument();
    const timers = createFakeCameraTimers();
    const reportedTracks: (FakeVideoTrack | null)[] = [];

    const controls = shareCameraVideo({
      track,
      document,
      timers,
      reportCameraTrack: (reportedTrack) => reportedTracks.push(reportedTrack),
    });

    controls.close();
    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS);
    document.setHidden(true);

    expect(reportedTracks).toEqual([track, null]);
    expect(timers.pendingCount()).toBe(0);
    expect(document.listenerCount()).toBe(0);
  });
});
