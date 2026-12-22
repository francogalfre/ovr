import { describe, expect, test } from "bun:test";

import { createBrowserCameraCapture } from "@/camera/browser-capture";

describe("createBrowserCameraCapture", () => {
  test("tells the model the camera is off when there is no video", async () => {
    const capture = createBrowserCameraCapture(null);

    await expect(capture(1280)).rejects.toThrow("The camera is off");
  });
});
