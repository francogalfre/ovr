import { describe, expect, test } from "bun:test";

import { findRequestedLabel, normalizeLabel } from "@ovr/live/point/label";

describe("normalizeLabel", () => {
  test("ignores case, punctuation and a leading article", () => {
    expect(normalizeLabel("The Short Screw.")).toBe("short screw");
    expect(normalizeLabel("el tornillo corto")).toBe("tornillo corto");
  });

  test("keeps a label that is only an article", () => {
    expect(normalizeLabel("the")).toBe("the");
  });
});

describe("findRequestedLabel", () => {
  test("matches a label that differs only in article, case or punctuation", () => {
    expect(findRequestedLabel("short screw", ["the short screw", "the hole"])).toBe(
      "the short screw",
    );
  });

  test("matches a shorter model label when exactly one request contains its words", () => {
    expect(findRequestedLabel("left panel", ["the left panel door"])).toBe("the left panel door");
  });

  test("refuses a model label that matches two requests", () => {
    expect(findRequestedLabel("screw", ["short screw", "long screw"])).toBeNull();
  });

  test("does not match a label inside another word", () => {
    expect(findRequestedLabel("spinner", ["pin"])).toBeNull();
  });

  test("returns null when no request matches", () => {
    expect(findRequestedLabel("dial", ["the screw"])).toBeNull();
  });
});
