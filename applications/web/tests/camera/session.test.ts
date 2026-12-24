import { describe, expect, test } from "bun:test";

import type { CameraStatus } from "@/camera/schema";
import { openCameraPreview } from "@/camera/session";

import type { FakeCameraStream } from "@tests/camera/fakes";
import {
  createFakeCameraStream,
  createGrantingCameraDevices,
  createRefusingCameraDevices,
} from "@tests/camera/fakes";

const USER_CAMERA = { facing: "user", deviceId: null, isExact: false } as const;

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
      choice: USER_CAMERA,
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
      choice: USER_CAMERA,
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
      choice: USER_CAMERA,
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
      choice: USER_CAMERA,
      showStream: () => {},
      reportStatus: (status) => reportedStatuses.push(status),
    });

    await waitForPendingPromises();

    expect(reportedStatuses).toEqual(["starting", "denied"]);
  });

  test("reports an insecure page instead of throwing", () => {
    const reportedStatuses: CameraStatus[] = [];

    openCameraPreview({
      mediaDevices: undefined,
      choice: USER_CAMERA,
      showStream: () => {},
      reportStatus: (status) => reportedStatuses.push(status),
    });

    expect(reportedStatuses).toEqual(["insecure"]);
  });

  test("shows a camera stream started in the tap without asking again", async () => {
    const stream = createFakeCameraStream();
    const reportedStatuses: CameraStatus[] = [];
    const shownStreams: FakeCameraStream[] = [];

    const closeCameraPreview = openCameraPreview({
      mediaDevices: undefined,
      choice: USER_CAMERA,
      startedCamera: Promise.resolve({ isReady: true, stream }),
      showStream: (shownStream) => shownStreams.push(shownStream),
      reportStatus: (status) => reportedStatuses.push(status),
    });

    await waitForPendingPromises();

    expect(shownStreams).toEqual([stream]);
    expect(reportedStatuses).toEqual(["starting", "live"]);

    closeCameraPreview();
    expect(stream.tracks.every((track) => track.isStopped)).toBe(true);
  });

  test("reports a failure from a camera started in the tap", async () => {
    const reportedStatuses: CameraStatus[] = [];

    openCameraPreview({
      mediaDevices: undefined,
      choice: USER_CAMERA,
      startedCamera: Promise.resolve({ isReady: false, status: "denied" }),
      showStream: () => {},
      reportStatus: (status) => reportedStatuses.push(status),
    });

    await waitForPendingPromises();

    expect(reportedStatuses).toEqual(["starting", "denied"]);
  });
});
