import { describe, expect, test } from "bun:test";

import {
  buildCameraConstraints,
  describeCameraFailure,
  startCameraStream,
  stopCameraStream,
} from "@/camera/stream";

import { createFakeCameraStream, createGrantingCameraDevices } from "@tests/camera/fakes";

const USER_CAMERA = { facing: "user", deviceId: null, isExact: false } as const;

describe("startCameraStream", () => {
  test("asks for video only, with the requested facing", async () => {
    const stream = createFakeCameraStream();
    const mediaDevices = createGrantingCameraDevices(stream);

    const startedStream = await startCameraStream({ mediaDevices, choice: USER_CAMERA });

    expect(startedStream).toBe(stream);
    expect(mediaDevices.requestedConstraints).toEqual([buildCameraConstraints(USER_CAMERA)]);
    expect(buildCameraConstraints(USER_CAMERA).audio).toBe(false);
  });

  test("demands the exact facing when switching", () => {
    const constraints = buildCameraConstraints({
      facing: "environment",
      deviceId: null,
      isExact: true,
    });

    expect(constraints.video).toMatchObject({ facingMode: { exact: "environment" } });
  });

  test("picks a camera by identifier when it reports no facing", () => {
    const constraints = buildCameraConstraints({ facing: "user", deviceId: "b", isExact: true });

    expect(constraints.video).toMatchObject({ deviceId: { exact: "b" } });
    expect(constraints.video).not.toHaveProperty("facingMode");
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

  test("reads a missing device as missing", () => {
    const refusal = new Error("No camera");
    refusal.name = "NotFoundError";

    expect(describeCameraFailure(refusal)).toBe("missing");
  });

  test("reads any other error as failed", () => {
    expect(describeCameraFailure(new Error("Device busy"))).toBe("failed");
  });
});
