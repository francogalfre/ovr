import { describe, expect, test } from "bun:test";

import type { Provider } from "@ovr/contracts/provider/schema";
import { NOOP_LOGGER } from "@ovr/observability/logger";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";
import { buildSessionOptions } from "@ovr/copilot/session/connect";
import { SETTINGS } from "@ovr/copilot/tests/session/fakes";

const DOCUMENTS: InstructionDocuments = {
  soul: "THE SOUL",
  backend: "THE BACKEND",
  delegation: "THE DELEGATION",
  skills: ["FIRST SKILL", "SECOND SKILL"],
};

const TASK = "# Task in progress";

const MEMORY = "# About the user";

function build(provider: Provider) {
  return buildSessionOptions({ ...SETTINGS, provider }, DOCUMENTS, NOOP_LOGGER, TASK, MEMORY);
}

describe("buildSessionOptions", () => {
  test("gives both providers the same persona, skills, tools and task", () => {
    const gemini = build("gemini");
    const openai = build("openai");

    expect(openai.tools).toBe(gemini.tools);
    expect(gemini.systemInstruction).toContain(DOCUMENTS.soul);
    expect(openai.systemInstruction).toContain(DOCUMENTS.soul);

    for (const skill of DOCUMENTS.skills) {
      expect(gemini.systemInstruction).toContain(skill);
      expect(openai.backendInstruction).toContain(skill);
    }

    expect(gemini.systemInstruction).toContain(TASK);
    expect(openai.systemInstruction).toContain(TASK);
    expect(openai.backendInstruction).toContain(TASK);
    expect(gemini.systemInstruction).toContain(MEMORY);
    expect(openai.systemInstruction).toContain(MEMORY);
    expect(openai.backendInstruction).toContain(MEMORY);
  });
});
