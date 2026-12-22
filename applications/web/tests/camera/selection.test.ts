import { describe, expect, test } from "bun:test";

import { createCameraSelection, reduceCameraSelection } from "@/camera/selection";

const FRONT = { facing: "user", deviceId: null, isExact: false } as const;
const REAR = { facing: "environment", deviceId: null, isExact: true } as const;

describe("reduceCameraSelection", () => {
  const switched = reduceCameraSelection(createCameraSelection(FRONT), {
    type: "switch",
    next: REAR,
  });

  test("goes back to the previous camera when the new one fails", () => {
    const reverted = reduceCameraSelection(switched, { type: "status", status: "failed" });

    expect(reverted.current).toBe(FRONT);
    expect(reverted.hasSwitchFailed).toBe(true);
  });

  test("keeps the new camera once it is live", () => {
    const live = reduceCameraSelection(switched, { type: "status", status: "live" });

    expect(live.current).toBe(REAR);
    expect(live.previous).toBeNull();
    expect(live.hasSwitchFailed).toBe(false);
  });

  test("reports the failure when there is no camera to go back to", () => {
    const failed = reduceCameraSelection(createCameraSelection(FRONT), {
      type: "status",
      status: "denied",
    });

    expect(failed.current).toBe(FRONT);
    expect(failed.status).toBe("denied");
  });
});
