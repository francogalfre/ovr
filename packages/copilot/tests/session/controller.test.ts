import { describe, expect, test } from "bun:test";

import { createFakeLiveSession } from "@ovr/contracts/live/fake";
import { createSessionController } from "@ovr/copilot/session/controller";
import { createFakeTrack, createSessionHarness, SETTINGS } from "@ovr/copilot/tests/session/fakes";

const TOOL_CALL = { callId: "call-1", name: "clear", arguments: {} };

describe("createSessionController", () => {
  test("connects with every tool and the direct instruction for Gemini", async () => {
    const harness = createSessionHarness();

    await createSessionController(harness.dependencies).start(SETTINGS);
    const [options] = harness.createdOptions;

    expect(harness.events).toEqual(["start", "connected"]);
    expect(harness.readClearCount()).toBe(1);
    expect(options?.tools.map((tool) => tool.name)).toEqual([
      "overlay",
      "find",
      "sketch",
      "diagram",
      "object",
      "room",
      "hands",
      "clear",
      "start_task",
      "next_step",
      "check_step",
      "read_photo",
      "remember",
    ]);
    expect(options?.systemInstruction).toContain("SKILL");
    expect(options?.language).toBe("es-AR");
  });

  test("drops the remembered camera view on a camera change and at the end", async () => {
    let forgetCount = 0;
    const harness = createSessionHarness();
    const controller = createSessionController({
      ...harness.dependencies,
      forgetSearchView: () => {
        forgetCount += 1;
      },
    });
    await controller.start(SETTINGS);
    const afterStart = forgetCount;

    controller.shareCamera(null);
    controller.stop();

    expect(forgetCount - afterStart).toBe(2);
  });

  test("drops the remembered hands call when the session ends", async () => {
    let forgetCount = 0;
    const harness = createSessionHarness();
    const controller = createSessionController({
      ...harness.dependencies,
      forgetShownHands: () => {
        forgetCount += 1;
      },
    });
    await controller.start(SETTINGS);
    const afterStart = forgetCount;

    controller.stop();

    expect(forgetCount - afterStart).toBe(1);
  });

  test("gives OpenAI a voice instruction and a backend instruction", async () => {
    const harness = createSessionHarness();

    await createSessionController(harness.dependencies).start({ ...SETTINGS, provider: "openai" });
    const [options] = harness.createdOptions;

    expect(options?.systemInstruction).toContain("DELEGATION");
    expect(options?.systemInstruction).not.toContain("SKILL");
    expect(options).toMatchObject({ backendInstruction: expect.stringContaining("BACKEND") });
  });

  test("answers tool calls on the current session", async () => {
    const harness = createSessionHarness();
    await createSessionController(harness.dependencies).start(SETTINGS);

    harness.sessions[0]?.play({ type: "toolCall", toolCall: TOOL_CALL });
    await Bun.sleep(0);

    expect(harness.sessions[0]?.toolResponses).toEqual([
      { callId: "call-1", output: { drawn: [] } },
    ]);
  });

  test("drops a tool answer that arrives after the session stopped", async () => {
    const harness = createSessionHarness();
    const controller = createSessionController(harness.dependencies);
    await controller.start(SETTINGS);

    harness.sessions[0]?.play({ type: "toolCall", toolCall: TOOL_CALL });
    controller.stop();
    await Bun.sleep(0);

    expect(harness.sessions[0]?.toolResponses).toEqual([]);
    expect(harness.toolRequests[0]?.isCurrentSession()).toBe(false);
  });

  test("ignores events from a stopped session", async () => {
    const harness = createSessionHarness();
    const controller = createSessionController(harness.dependencies);
    await controller.start(SETTINGS);
    controller.stop();
    const eventCount = harness.events.length;

    harness.sessions[0]?.play({ type: "speakingStarted" });

    expect(harness.events.length).toBe(eventCount);
    expect(harness.microphone.isStopped).toBe(true);
  });

  test("releases a microphone granted after the user cancelled", async () => {
    const harness = createSessionHarness();
    const controller = createSessionController(harness.dependencies);

    const starting = controller.start(SETTINGS);
    controller.stop();
    await starting;

    expect(harness.microphone.isStopped).toBe(true);
    expect(harness.sessions).toEqual([]);
  });

  test("reports a classified failure once and releases the session", async () => {
    const harness = createSessionHarness({
      connectError: { message: "OpenAI Live setup failed (401)" },
    });

    await createSessionController(harness.dependencies).start(SETTINGS);

    expect(harness.failures.at(-1)).toBe("invalidKey");
    expect(harness.events).toEqual(["start", "error"]);
    expect(harness.microphone.isStopped).toBe(true);
  });

  test("keeps the failure the session emitted during connect", async () => {
    const harness = createSessionHarness({
      connectEvents: [{ type: "error", error: { message: "You exceeded your current quota" } }],
    });

    await createSessionController(harness.dependencies).start(SETTINGS);

    expect(harness.failures.at(-1)).toBe("limit");
    expect(harness.events).toEqual(["start", "error"]);
  });

  test("fails without connecting when the provider closes during connect", async () => {
    const session = createFakeLiveSession();
    const harness = createSessionHarness(
      {},
      { createSession: () => ({ ...session, connect: async () => session.close() }) },
    );

    await createSessionController(harness.dependencies).start(SETTINGS);

    expect(harness.events).toEqual(["start", "error"]);
    expect(harness.microphone.isStopped).toBe(true);
  });

  test("asks for the microphone when access is denied", async () => {
    const denied = Object.assign(new Error("Permission denied"), { name: "NotAllowedError" });
    const harness = createSessionHarness(
      {},
      {
        startMicrophone: async () => {
          throw denied;
        },
      },
    );

    await createSessionController(harness.dependencies).start(SETTINGS);

    expect(harness.failures.at(-1)).toBe("microphoneDenied");
  });

  test("shares a clone of the camera and replaces it when the camera changes", async () => {
    const harness = createSessionHarness();
    const controller = createSessionController(harness.dependencies);
    const camera = createFakeTrack();
    controller.shareCamera(camera);
    await controller.start(SETTINGS);

    controller.shareCamera(null);

    expect(harness.sessions[0]?.connects[0]?.camera).toBe(camera.clones[0] ?? null);
    expect(camera.clones[0]?.isStopped).toBe(true);
    expect(camera.isStopped).toBe(false);
    expect(harness.sessions[0]?.cameraTracks).toEqual([null]);
  });

  test("disposes without reporting new state", async () => {
    const harness = createSessionHarness();
    const controller = createSessionController(harness.dependencies);
    await controller.start(SETTINGS);
    const eventCount = harness.events.length;

    controller.dispose();

    expect(harness.events.length).toBe(eventCount);
    expect(harness.microphone.isStopped).toBe(true);
  });
});

function readTask(): string {
  return "# Task in progress";
}

async function playNextStep(provider: typeof SETTINGS.provider, name = "next_step") {
  const harness = createSessionHarness({}, { readTaskContext: readTask });
  await createSessionController(harness.dependencies).start({ ...SETTINGS, provider });
  const toolCall = { callId: "call-1", name, arguments: {} };

  harness.sessions[0]?.play({ type: "toolCall", toolCall });
  await Bun.sleep(0);

  return harness;
}

describe("createSessionController with a task", () => {
  for (const provider of ["gemini", "openai"] as const) {
    test(`gives a new ${provider} session the current step`, async () => {
      const { createdOptions } = await playNextStep(provider);

      expect(createdOptions[0]?.systemInstruction).toContain(readTask());
      expect(createdOptions[0]).toMatchObject({
        backendInstruction: expect.stringContaining(readTask()),
      });
    });
  }

  test("keeps the step for a new attempt instead of sending it twice", async () => {
    const harness = await playNextStep("openai");

    expect(harness.sessions[0]?.resumeContexts).toEqual([readTask()]);
    expect(harness.sessions[0]?.contexts).toEqual([]);
  });

  test("keeps the step a check moved to for a new attempt", async () => {
    const harness = await playNextStep("openai", "check_step");

    expect(harness.sessions[0]?.resumeContexts).toEqual([readTask()]);
  });

  test("draws the step again after a new session connects", async () => {
    const harness = createSessionHarness({}, { readTaskContext: readTask });

    await createSessionController(harness.dependencies).start(SETTINGS);

    expect(harness.toolRequests.map((request) => request.toolCall)).toEqual([
      { callId: "restore", name: "next_step", arguments: { go: "repeat" } },
    ]);
  });

  test("draws the step again on a new camera only while a session is open", async () => {
    const harness = createSessionHarness({}, { readTaskContext: readTask });
    const controller = createSessionController(harness.dependencies);

    controller.redrawStep();
    expect(harness.toolRequests).toHaveLength(0);

    await controller.start(SETTINGS);
    controller.redrawStep();
    expect(harness.toolRequests).toHaveLength(2);

    controller.stop();
    controller.redrawStep();
    expect(harness.toolRequests).toHaveLength(2);
  });

  test("ends the task when the user stops and keeps it when the provider closes", async () => {
    let endedCount = 0;
    const harness = createSessionHarness({}, { endTask: () => (endedCount += 1) });
    const controller = createSessionController(harness.dependencies);
    await controller.start(SETTINGS);

    harness.sessions[0]?.close();
    await controller.start(SETTINGS);
    controller.dispose();

    expect(endedCount).toBe(0);
    controller.stop();
    expect(endedCount).toBe(1);
  });
});
