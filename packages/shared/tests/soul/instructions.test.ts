import { describe, expect, test } from "bun:test";

import {
  buildBackendInstruction,
  buildDirectInstruction,
  buildVoiceInstruction,
} from "@ovr/shared/soul/instructions";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";

const DOCUMENTS: InstructionDocuments = {
  soul: "SOUL\n",
  backend: "BACKEND\n",
  delegation: "DELEGATION\n",
  skills: ["FIRST SKILL\n", "SECOND SKILL\n"],
};

const REQUEST = { language: "es-AR", documents: DOCUMENTS };

describe("instruction builders", () => {
  test("direct instruction joins the soul, every skill and the language", () => {
    const instruction = buildDirectInstruction(REQUEST);

    expect(instruction.startsWith("SOUL\n\nFIRST SKILL\n\nSECOND SKILL\n\n# Language")).toBe(true);
    expect(instruction).toContain('"es-AR"');
    expect(instruction).not.toContain("BACKEND");
    expect(instruction).not.toContain("DELEGATION");
  });

  test("voice instruction carries the soul and the delegation rules without skills", () => {
    const instruction = buildVoiceInstruction(REQUEST);

    expect(instruction.startsWith("SOUL\n\nDELEGATION\n\n# Language")).toBe(true);
    expect(instruction).not.toContain("SKILL");
  });

  test("backend instruction carries the backend role and every skill", () => {
    const instruction = buildBackendInstruction(REQUEST);

    expect(instruction.startsWith("BACKEND\n\nFIRST SKILL\n\nSECOND SKILL\n\n# Language")).toBe(
      true,
    );
    expect(instruction).not.toContain("SOUL");
  });

  test("appends the task in progress to every instruction", () => {
    const request = { ...REQUEST, task: "# Task in progress" };
    const builders = [buildDirectInstruction, buildVoiceInstruction, buildBackendInstruction];

    for (const build of builders) {
      expect(build(request).endsWith("# Task in progress")).toBe(true);
    }
  });
});
