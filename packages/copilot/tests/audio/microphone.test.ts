import { describe, expect, test } from "bun:test";

import { MICROPHONE_STATUS_MESSAGES } from "@ovr/copilot/audio/messages";
import {
  buildMicrophoneConstraints,
  describeMicrophoneFailure,
  setMicrophoneMuted,
  startMicrophone,
} from "@ovr/copilot/audio/microphone";
import {
  createFakeMicrophoneStream,
  createFakeMicrophoneTrack,
  createGrantingMicrophoneDevices,
} from "@ovr/copilot/tests/audio/fakes";

describe("startMicrophone", () => {
  test("asks for echo cancellation, noise suppression and auto gain", async () => {
    const stream = createFakeMicrophoneStream();
    const mediaDevices = createGrantingMicrophoneDevices(stream);

    const track = await startMicrophone({ mediaDevices });

    expect(stream.audioTracks.some((audioTrack) => audioTrack === track)).toBe(true);
    expect(mediaDevices.requestedConstraints).toEqual([buildMicrophoneConstraints()]);
    expect(buildMicrophoneConstraints().video).toBe(false);
    expect(buildMicrophoneConstraints().audio).toEqual({
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    });
  });
});

describe("setMicrophoneMuted", () => {
  test("disables the track while muted and enables it when unmuted", () => {
    const track = createFakeMicrophoneTrack();

    setMicrophoneMuted(track, true);
    expect(track.enabled).toBe(false);

    setMicrophoneMuted(track, false);
    expect(track.enabled).toBe(true);
  });
});

describe("describeMicrophoneFailure", () => {
  test("reads a permission refusal as denied", () => {
    const refusal = new Error("Permission denied");
    refusal.name = "NotAllowedError";

    expect(describeMicrophoneFailure(refusal)).toBe("denied");
  });

  test("reads any other error as failed", () => {
    expect(describeMicrophoneFailure(new Error("Device busy"))).toBe("failed");
  });

  test("has a clear message for a denied permission", () => {
    const refusal = new Error("Permission denied");
    refusal.name = "NotAllowedError";
    const failure = describeMicrophoneFailure(refusal);

    expect(MICROPHONE_STATUS_MESSAGES[failure]).not.toBe("");
  });
});

describe("startMicrophone on an insecure page", () => {
  test("fails with a message about https instead of crashing", async () => {
    const error = await startMicrophone({ mediaDevices: undefined }).catch(
      (thrown: Error) => thrown,
    );

    expect(error).toBeInstanceOf(Error);
    expect(error instanceof Error && describeMicrophoneFailure(error)).toBe("insecure");
  });
});
