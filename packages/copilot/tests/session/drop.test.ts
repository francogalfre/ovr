import { describe, expect, test } from "bun:test";

import { createSessionController } from "@ovr/copilot/session/controller";
import { createSessionHarness, SETTINGS } from "@ovr/copilot/tests/session/fakes";

describe("a dropped conversation", () => {
  test("fails with its reason and can start again with a new microphone", async () => {
    let microphoneCount = 0;
    const harness = createSessionHarness();
    const controller = createSessionController({
      ...harness.dependencies,
      startMicrophone: () => {
        microphoneCount += 1;

        return harness.dependencies.startMicrophone();
      },
    });
    await controller.start(SETTINGS);

    harness.sessions[0]?.close();

    expect(harness.failures.at(-1)).toBe("dropped");
    expect(harness.events.at(-1)).toBe("error");

    const retry = controller.start(SETTINGS);

    expect(microphoneCount).toBe(2);
    await retry;
  });

  test.each([
    ["connection lost", "dropped"],
    ["429 rate limit", "limit"],
  ])("reports %s after connecting as %s", async (message, failure) => {
    const harness = createSessionHarness();
    await createSessionController(harness.dependencies).start(SETTINGS);

    harness.sessions[0]?.play({ type: "error", error: { message } });

    expect(String(harness.failures.at(-1))).toBe(failure);
  });

  test("keeps the transcript off the screen", async () => {
    const harness = createSessionHarness();
    await createSessionController(harness.dependencies).start(SETTINGS);
    const shownBefore = harness.notices.length;

    harness.sessions[0]?.play({
      type: "transcript",
      transcript: { source: "model", text: "Girá la perilla." },
    });

    expect(harness.notices).toHaveLength(shownBefore);
  });
});
