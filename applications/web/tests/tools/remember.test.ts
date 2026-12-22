import { describe, expect, test } from "bun:test";

import { answerToolCall } from "@/tools/dispatch";

import { createMemoryHarness } from "@tests/memory/fakes";
import { createToolCall, createToolHarness } from "@tests/tools/fakes";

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
      note: expect.stringContaining("only for this session"),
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
