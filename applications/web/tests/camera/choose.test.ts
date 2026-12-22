import { describe, expect, test } from "bun:test";

import { chooseInitialCamera, chooseNextCamera } from "@/camera/choose";
import { listCameraIds } from "@/camera/devices";
import { readCameraFacing } from "@/camera/facing";

describe("chooseInitialCamera", () => {
  test("starts phones on the rear camera and computers on the front one", () => {
    expect(chooseInitialCamera(true).facing).toBe("environment");
    expect(chooseInitialCamera(false).facing).toBe("user");
    expect(chooseInitialCamera(true).isExact).toBe(false);
  });
});

describe("chooseNextCamera", () => {
  test("flips between rear and front by facing", () => {
    expect(chooseNextCamera({ facingMode: "environment" }, [], "environment").facing).toBe("user");
    expect(chooseNextCamera({ facingMode: "user" }, [], "user").facing).toBe("environment");
  });

  test("cycles identifiers when the camera reports no facing", () => {
    expect(chooseNextCamera({ deviceId: "a" }, ["a", "b"], "user").deviceId).toBe("b");
    expect(chooseNextCamera({ deviceId: "b" }, ["a", "b"], "user").deviceId).toBe("a");
  });
});

describe("listCameraIds", () => {
  test("keeps only the video inputs", async () => {
    const cameraIds = await listCameraIds({
      enumerateDevices: async () => [
        { kind: "audioinput", deviceId: "microphone" },
        { kind: "videoinput", deviceId: "front" },
        { kind: "videoinput", deviceId: "rear" },
      ],
    });

    expect(cameraIds).toEqual(["front", "rear"]);
  });
});

function track(label: string) {
  return { label, getSettings: () => ({}) };
}

describe("facing of a camera that reports none", () => {
  test("is read from the device label", () => {
    expect(readCameraFacing(track("Back Camera"), "user")).toBe("environment");
    expect(readCameraFacing(track("FaceTime HD Camera"), "environment")).toBe("user");
  });

  test("is not mirrored after switching away from the front camera", () => {
    const next = chooseNextCamera({ deviceId: "a" }, ["a", "b"], "user");

    expect(readCameraFacing(track("USB Camera"), next.facing)).toBe("environment");
  });
});
