import { describe, expect, test } from "bun:test";

import { CAMERA_IDLE_IN_MILLISECONDS } from "@/camera/limits";
import { shareCameraVideo } from "@/camera/video";
import { createSessionController } from "@/session/controller";

import { createFakeCameraDocument, createFakeCameraTimers } from "@tests/camera/media";
import { createFakeTrack, createSessionHarness, SETTINGS } from "@tests/session/fakes";

async function startSharedSession() {
  const harness = createSessionHarness();
  const controller = createSessionController(harness.dependencies);
  const track = createFakeTrack();
  const document = createFakeCameraDocument();
  const timers = createFakeCameraTimers();
  const video = shareCameraVideo({
    track,
    document,
    timers,
    reportCameraTrack: controller.shareCamera,
  });
  await controller.start(SETTINGS);

  return { harness, controller, track, document, timers, video };
}

function isSendingVideo(track: ReturnType<typeof createFakeTrack>): boolean {
  return track.clones.some((clone) => !clone.isStopped);
}

describe("video leaving the device", () => {
  test("stops while hidden and resumes when visible", async () => {
    const { track, document } = await startSharedSession();

    document.setHidden(true);
    expect(isSendingVideo(track)).toBe(false);

    document.setHidden(false);
    expect(isSendingVideo(track)).toBe(true);
  });

  test("stops when turned off and resumes when turned on", async () => {
    const { track, video } = await startSharedSession();

    video.setCameraEnabled(false);
    expect(isSendingVideo(track)).toBe(false);

    video.setCameraEnabled(true);
    expect(isSendingVideo(track)).toBe(true);
  });

  test("stops after the idle time and resumes on the next question", async () => {
    const { track, timers, video, harness } = await startSharedSession();

    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS);
    expect(isSendingVideo(track)).toBe(false);
    expect(harness.sessions[0]?.cameraTracks.at(-1)).toBeNull();

    video.recordQuestion();
    expect(isSendingVideo(track)).toBe(true);
  });
});

describe("muting the microphone", () => {
  test("silences the track and keeps the session open", async () => {
    const { controller, harness } = await startSharedSession();

    controller.setMuted(true);

    expect(harness.microphone.enabled).toBe(false);
    expect(harness.events).toEqual(["start", "connected"]);

    controller.setMuted(false);
    expect(harness.microphone.enabled).toBe(true);
  });
});

async function startListeningSession() {
  const speech = { report: () => {} };
  const harness = createSessionHarness();
  const controller = createSessionController({
    ...harness.dependencies,
    watchMicrophone: (_track, onSpeech) => {
      speech.report = onSpeech;

      return () => {};
    },
    recordActivity: () => video.recordQuestion(),
  });
  const track = createFakeTrack();
  const timers = createFakeCameraTimers();
  const video = shareCameraVideo({
    track,
    document: createFakeCameraDocument(),
    timers,
    reportCameraTrack: controller.shareCamera,
  });
  await controller.start(SETTINGS);
  timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS);

  return { controller, track, timers, video, speech };
}

describe("video while someone is talking", () => {
  test("resumes on the first speech level, before any transcript", async () => {
    const { track, speech } = await startListeningSession();

    speech.report();

    expect(isSendingVideo(track)).toBe(true);
  });

  test("ignores the microphone while muted", async () => {
    const { controller, track, speech } = await startListeningSession();

    controller.setMuted(true);
    speech.report();

    expect(isSendingVideo(track)).toBe(false);
  });

  test("stays on for as long as Ovr is speaking", async () => {
    const { track, timers, video } = await startListeningSession();

    video.setSpeaking(true);
    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS * 2);
    expect(isSendingVideo(track)).toBe(true);

    video.setSpeaking(false);
    timers.advanceBy(CAMERA_IDLE_IN_MILLISECONDS);
    expect(isSendingVideo(track)).toBe(false);
  });
});

describe("mute state after a failed session", () => {
  test("is cleared", async () => {
    const shown: boolean[] = [];
    const harness = createSessionHarness({}, { showMuted: (isMuted) => shown.push(isMuted) });
    const controller = createSessionController(harness.dependencies);
    await controller.start(SETTINGS);
    controller.setMuted(true);

    harness.sessions[0]?.play({ type: "error", error: { message: "401" } });

    expect(harness.events.at(-1)).toBe("error");
    expect(shown.at(-1)).toBe(false);
  });
});
