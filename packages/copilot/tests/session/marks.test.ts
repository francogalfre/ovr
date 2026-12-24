import { describe, expect, test } from "bun:test";

import { createSessionController } from "@ovr/copilot/session/controller";
import { createSessionHarness, SETTINGS } from "@ovr/copilot/tests/session/fakes";

const CASES = [
  ["session_expired", "expired"],
  ["no_credit", "noCredit"],
  ["rejected_setup", "rejectedSetup"],
] as const;

describe("a live session that fails after connecting", () => {
  for (const [marker, failure] of CASES) {
    test(`clears the marks and keeps the task after ${marker}`, async () => {
      let endCount = 0;
      const harness = createSessionHarness({}, { endTask: () => (endCount += 1) });
      await createSessionController(harness.dependencies).start(SETTINGS);

      harness.sessions[0]?.play({ type: "error", error: { message: `(${marker})` } });

      expect(harness.failures.at(-1)).toBe(failure);
      expect(harness.readClearCount()).toBe(2);
      expect(endCount).toBe(0);
    });
  }
});
