import { describe, expect, test } from "bun:test";

import { OBJECT_MODELS } from "@ovr/contracts/object/models";
import { OBJECT_TOOL_DEFINITION } from "@ovr/shared/tools/object";

describe("object tool", () => {
  test("shows the model no list of things to steer to", () => {
    const text = JSON.stringify(OBJECT_TOOL_DEFINITION);

    for (const path of Object.values(OBJECT_MODELS)) {
      expect(text).not.toContain(path);
    }

    expect(text).not.toContain("ready model");
    expect(text).not.toContain("🍅");
  });

  test("tells the model never to offer a list, a substitute or a limit", () => {
    expect(OBJECT_TOOL_DEFINITION.description).toContain(
      "never offer a list, a substitute or a limit",
    );
  });

  test("offers the picture from the camera", () => {
    expect(JSON.stringify(OBJECT_TOOL_DEFINITION.parameters)).toContain("fromCamera");
  });
});
