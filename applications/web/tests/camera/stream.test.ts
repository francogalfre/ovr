import { describe, expect, test } from "bun:test";

import {
  buildCameraConstraints,
  describeCameraFailure,
  startCameraStream,
  stopCameraStream,
} from "@/camera/stream";

import { createFakeCameraStream, createGrantingCameraDevices } from "@tests/camera/fakes";

describe("startCameraStream", () => {
  test("asks for video only, with the requested facing", async () => {
    const stream = createFakeCameraStream();
    const mediaDevices = createGrantingCameraDevices(stream);

    const startedStream = await startCameraStream({ mediaDevices, facing: "user" });

    expect(startedStream).toBe(stream);
    expect(mediaDevices.requestedConstraints).toEqual([buildCameraConstraints("user")]);
    expect(buildCameraConstraints("user").audio).toBe(false);
  });
});

describe("stopCameraStream", () => {
  test("stops every track of the stream", () => {
    const stream = createFakeCameraStream();

    stopCameraStream(stream);

    expect(stream.tracks.every((track) => track.isStopped)).toBe(true);
  });
});

describe("describeCameraFailure", () => {
  test("reads a permission refusal as denied", () => {
    const refusal = new Error("Permission denied");
    refusal.name = "NotAllowedError";

    expect(describeCameraFailure(refusal)).toBe("denied");
  });

  test("reads any other error as failed", () => {
    expect(describeCameraFailure(new Error("Device busy"))).toBe("failed");
  });
});
