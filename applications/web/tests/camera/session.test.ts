import { describe, expect, test } from "bun:test";

import type { CameraStatus } from "@/camera/schema";
import { openCameraPreview } from "@/camera/session";

import type { FakeCameraStream } from "@tests/camera/fakes";
import {
  createFakeCameraStream,
  createGrantingCameraDevices,
  createRefusingCameraDevices,
} from "@tests/camera/fakes";

function waitForPendingPromises(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("openCameraPreview", () => {
  test("shows the stream and reports it live once the camera starts", async () => {
    const stream = createFakeCameraStream();
    const reportedStatuses: CameraStatus[] = [];
    const shownStreams: FakeCameraStream[] = [];

    openCameraPreview({
      mediaDevices: createGrantingCameraDevices(stream),
      facing: "user",
      showStream: (shownStream) => shownStreams.push(shownStream),
      reportStatus: (status) => reportedStatuses.push(status),
    });

    await waitForPendingPromises();

    expect(shownStreams).toEqual([stream]);
    expect(reportedStatuses).toEqual(["starting", "live"]);
  });

  test("stops the camera when the preview closes", async () => {
    const stream = createFakeCameraStream();

    const closeCameraPreview = openCameraPreview({
      mediaDevices: createGrantingCameraDevices(stream),
      facing: "user",
      showStream: () => {},
      reportStatus: () => {},
    });

    await waitForPendingPromises();
    closeCameraPreview();

    expect(stream.tracks.every((track) => track.isStopped)).toBe(true);
  });

  test("stops a stream that arrives after the preview already closed", async () => {
    const stream = createFakeCameraStream();
    const shownStreams: FakeCameraStream[] = [];

    const closeCameraPreview = openCameraPreview({
      mediaDevices: createGrantingCameraDevices(stream),
      facing: "user",
      showStream: (shownStream) => shownStreams.push(shownStream),
      reportStatus: () => {},
    });

    closeCameraPreview();
    await waitForPendingPromises();

    expect(shownStreams).toEqual([]);
    expect(stream.tracks.every((track) => track.isStopped)).toBe(true);
  });

  test("reports denied when the user refuses the camera", async () => {
    const reportedStatuses: CameraStatus[] = [];

    openCameraPreview({
      mediaDevices: createRefusingCameraDevices("NotAllowedError"),
      facing: "user",
      showStream: () => {},
      reportStatus: (status) => reportedStatuses.push(status),
    });

    await waitForPendingPromises();

    expect(reportedStatuses).toEqual(["starting", "denied"]);
  });
});
