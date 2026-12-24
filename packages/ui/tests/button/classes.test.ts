import { describe, expect, test } from "bun:test";

import {
  OUTLINE_CLASS_NAME,
  PRIMARY_CLASS_NAME,
  ROW_CLASS_NAME,
  TEXT_CLASS_NAME,
  WAITING_CLASS_NAME,
} from "@ovr/ui/button/classes";
import { QUIET_TOGGLE_CLASS_NAME } from "@ovr/ui/session/toggle";

const INTERACTIVE = [
  OUTLINE_CLASS_NAME,
  PRIMARY_CLASS_NAME,
  ROW_CLASS_NAME,
  TEXT_CLASS_NAME,
  QUIET_TOGGLE_CLASS_NAME,
];

describe("button classes", () => {
  test("give every control a transition, hover, press and focus without underlines", () => {
    for (const classes of INTERACTIVE) {
      expect(classes).toContain("duration-150");
      expect(classes).toContain("hover:");
      expect(classes).toContain("motion-safe:active:scale-[0.98]");
      expect(classes).toContain("focus-visible:outline");
      expect(classes).not.toContain("underline");
    }
  });

  test("gives the waiting button no hover", () => {
    expect(WAITING_CLASS_NAME).not.toContain("hover:");
  });
});
