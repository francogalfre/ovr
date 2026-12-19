import { describe, expect, test } from "bun:test";

import { selectCameraMessage } from "@/camera/messages";

describe("selectCameraMessage", () => {
  test("explains that voice works without camera access in Spanish", () => {
    expect(selectCameraMessage("denied", "es-AR")).toContain("solo el micrófono");
  });

  test("explains that voice works without camera access in English", () => {
    expect(selectCameraMessage("failed", "en-US")).toContain("only the microphone");
  });
});
