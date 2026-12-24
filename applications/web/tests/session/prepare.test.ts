import { describe, expect, test } from "bun:test";

import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { UnlockableAudio, UnlockingContext } from "@ovr/copilot/audio/schema";
import {
  createFakeMicrophoneTrack,
  createGrantingMicrophoneDevices,
  createRefusingMicrophoneDevices,
} from "@ovr/copilot/tests/audio/fakes";
import type { FakeMicrophoneTrack } from "@ovr/copilot/tests/audio/fakes";

import { createMicrophoneStarter, prepareSession } from "@/session/prepare";
import type { PreparedSession, PrepareSessionRequest } from "@/session/schema";
import {
  createFakeCameraStream,
  createGrantingCameraDevices,
  createRefusingCameraDevices,
} from "@tests/camera/fakes";
import type { FakeCameraStream } from "@tests/camera/fakes";

function createAudioHarness() {
  const played: (string | null)[] = [];
  let isResumed = false;
  const audio: UnlockableAudio<string> = {
    srcObject: null,
    play: async () => {
      played.push(audio.srcObject);
    },
  };
  const context: UnlockingContext<string> = {
    resume: async () => {
      isResumed = true;
    },
    createMediaStreamDestination: () => ({ stream: "silence" }),
  };

  return { audio, context, played, readIsResumed: () => isResumed };
}

describe("prepareSession", () => {
  test("asks for audio unlock, camera and microphone synchronously in the tap", async () => {
    const cameraStream = createFakeCameraStream();
    const microphoneTrack = createFakeMicrophoneTrack();
    const cameraDevices = createGrantingCameraDevices(cameraStream);
    const microphoneDevices = createGrantingMicrophoneDevices({
      audioTracks: [microphoneTrack],
      getAudioTracks: () => [microphoneTrack],
    });
    const audioHarness = createAudioHarness();
    const request: PrepareSessionRequest<FakeCameraStream, FakeMicrophoneTrack, string> = {
      cameraDevices,
      microphoneDevices,
      isTouchDevice: true,
      startRoom: null,
      audio: audioHarness.audio,
      context: audioHarness.context,
      logger: NOOP_LOGGER,
    };

    const prepared = prepareSession(request);

    expect(audioHarness.readIsResumed()).toBe(true);
    expect(audioHarness.played).toEqual(["silence"]);
    expect(cameraDevices.requestedConstraints.length).toBe(1);
    expect(cameraDevices.requestedConstraints[0]?.video).toMatchObject({
      facingMode: "environment",
    });
    expect(microphoneDevices.requestedConstraints.length).toBe(1);
    expect(microphoneDevices.requestedConstraints[0]?.audio).toMatchObject({
      echoCancellation: true,
    });

    const cameraResult = await prepared.camera;
    const microphoneResult = await prepared.microphone;

    expect(cameraResult).toEqual({ isReady: true, stream: cameraStream });
    expect(microphoneResult).toEqual({ isReady: true, value: microphoneTrack });
  });

  test("reports camera and microphone refusals instead of rejecting", async () => {
    const audioHarness = createAudioHarness();
    const request: PrepareSessionRequest<FakeCameraStream, FakeMicrophoneTrack, string> = {
      cameraDevices: createRefusingCameraDevices("NotAllowedError"),
      microphoneDevices: createRefusingMicrophoneDevices("NotAllowedError"),
      isTouchDevice: false,
      startRoom: null,
      audio: audioHarness.audio,
      context: audioHarness.context,
      logger: NOOP_LOGGER,
    };

    const prepared = prepareSession(request);
    const cameraResult = await prepared.camera;
    const microphoneResult = await prepared.microphone;

    expect(cameraResult).toEqual({ isReady: false, status: "denied" });
    expect(microphoneResult.isReady).toBe(false);
    if (!microphoneResult.isReady) {
      expect(microphoneResult.error.name).toBe("NotAllowedError");
    }
    expect(audioHarness.played).toEqual(["silence"]);
  });

  test("reports insecure contexts without throwing", async () => {
    const audioHarness = createAudioHarness();
    const request: PrepareSessionRequest<FakeCameraStream, FakeMicrophoneTrack, string> = {
      cameraDevices: undefined,
      microphoneDevices: undefined,
      isTouchDevice: false,
      startRoom: null,
      audio: audioHarness.audio,
      context: audioHarness.context,
      logger: NOOP_LOGGER,
    };

    const prepared: PreparedSession<FakeCameraStream, FakeMicrophoneTrack> =
      prepareSession(request);
    const cameraResult = await prepared.camera;
    const microphoneResult = await prepared.microphone;

    expect(cameraResult).toEqual({ isReady: false, status: "insecure" });
    expect(microphoneResult.isReady).toBe(false);
    if (!microphoneResult.isReady) {
      expect(microphoneResult.error.name).toBe("InsecureContextError");
    }
  });
});

describe("prepareSession on a room device", () => {
  test("asks for audio, motion and microphone in that order and opens no camera", () => {
    const order: string[] = [];
    const cameraDevices = createGrantingCameraDevices(createFakeCameraStream());
    const audioHarness = createAudioHarness();
    const track = createFakeMicrophoneTrack();
    const microphoneDevices = createGrantingMicrophoneDevices({
      audioTracks: [track],
      getAudioTracks: () => [track],
    });
    const request: PrepareSessionRequest<FakeCameraStream, FakeMicrophoneTrack, string> = {
      cameraDevices,
      microphoneDevices: {
        getUserMedia: (constraints) => {
          order.push("microphone");

          return microphoneDevices.getUserMedia(constraints);
        },
      },
      isTouchDevice: true,
      startRoom: () => order.push("motion"),
      audio: audioHarness.audio,
      context: {
        ...audioHarness.context,
        resume: () => {
          order.push("audio");

          return audioHarness.context.resume();
        },
      },
      logger: NOOP_LOGGER,
    };

    const prepared = prepareSession(request);

    expect(order).toEqual(["audio", "motion", "microphone"]);
    expect(prepared.camera).toBeNull();
    expect(cameraDevices.requestedConstraints).toEqual([]);
  });
});

describe("createMicrophoneStarter", () => {
  test("uses the prepared microphone once and then opens a new one", async () => {
    const preparedTrack = createFakeMicrophoneTrack();
    let defaultCount = 0;
    const start = createMicrophoneStarter<FakeMicrophoneTrack>({
      prepared: Promise.resolve({ isReady: true, value: preparedTrack }),
      startDefault: () => {
        defaultCount += 1;

        return Promise.resolve(createFakeMicrophoneTrack());
      },
    });

    expect(await start()).toBe(preparedTrack);
    expect(defaultCount).toBe(0);
    const nextTrack = await start();

    expect(nextTrack).not.toBe(preparedTrack);
    expect(defaultCount).toBe(1);
  });

  test("passes a prepared failure through and lets a retry ask again", async () => {
    const refusal = new Error("Microphone refused");
    let defaultCount = 0;
    const start = createMicrophoneStarter<FakeMicrophoneTrack>({
      prepared: Promise.resolve({ isReady: false, error: refusal }),
      startDefault: () => {
        defaultCount += 1;

        return Promise.resolve(createFakeMicrophoneTrack());
      },
    });

    await expect(start()).rejects.toBe(refusal);
    expect(defaultCount).toBe(0);
    expect((await start()).enabled).toBe(true);
    expect(defaultCount).toBe(1);
  });
});
