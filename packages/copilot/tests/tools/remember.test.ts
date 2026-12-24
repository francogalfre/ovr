import { describe, expect, test } from "bun:test";

import { answerToolCall } from "@ovr/copilot/tools/dispatch";
import { createMemoryHarness } from "@ovr/copilot/tests/memory/fakes";
import { createToolCall, createToolHarness } from "@ovr/copilot/tests/tools/fakes";

function createRememberHarness() {
  const memory = createMemoryHarness();
  const harness = createToolHarness({ memoryStore: memory.memoryStore });

  return { ...harness, memory };
}

describe("remember tool", () => {
  test("says it lasts only for this session without opt-in", async () => {
    const harness = createRememberHarness();

    const output = await answerToolCall(
      createToolCall("remember", { fact: "Tiene un taladro", units: "metric" }),
      harness.dependencies,
    );

    expect(output).toMatchObject({
      remembered: true,
      storedOnDevice: false,
      note: expect.stringContaining("Memory is off"),
    });
    expect(harness.memory.memoryStore.getSnapshot().profile).toEqual({ units: "metric" });
  });

  test("answers plainly when it is stored on the device", async () => {
    const harness = createRememberHarness();
    await harness.memory.memoryStore.setPersistent(true);

    const output = await answerToolCall(
      createToolCall("remember", { fact: "Tiene un taladro" }),
      harness.dependencies,
    );

    expect(output).toEqual({ remembered: true });
  });

  test("says the memory was deleted elsewhere, not that it was off", async () => {
    const harness = createRememberHarness();
    await harness.memory.memoryStore.setPersistent(true);
    await harness.memory.database.remove();

    const output = await answerToolCall(
      createToolCall("remember", { fact: "Tiene un taladro" }),
      harness.dependencies,
    );

    expect(output).toMatchObject({
      storedOnDevice: false,
      note: expect.stringContaining("deleted from another tab"),
    });
    expect(JSON.stringify(output)).not.toContain("Memory is off");
  });

  test("rejects a fact holding a key the app has, whatever its shape", async () => {
    const memory = createMemoryHarness();
    const harness = createToolHarness({
      memoryStore: memory.memoryStore,
      readHeldKeys: () => ["zz-Secreto-123"],
    });

    const output = await answerToolCall(
      createToolCall("remember", { fact: "mi clave es zz-secreto- 123" }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: "Nothing was remembered. API keys are never remembered." });
    expect(memory.memoryStore.getSnapshot().facts).toEqual([]);
  });

  test("gives a reason when it rejects a key and stores nothing", async () => {
    const harness = createRememberHarness();

    const output = await answerToolCall(
      createToolCall("remember", { fact: "sk-abcdefgh12345678" }),
      harness.dependencies,
    );

    expect(output).toEqual({ error: "Nothing was remembered. API keys are never remembered." });
    expect(harness.memory.memoryStore.getSnapshot().facts).toEqual([]);
  });
});
