import { describe, expect, test } from "bun:test";

import { StartTaskArgumentsSchema } from "@ovr/contracts/guide/task";

const TWO_STEPS = [{ say: "Juntá las frutas" }, { say: "Cortá la banana" }];

describe("StartTaskArgumentsSchema", () => {
  test("builds a task with empty drawings and no known errors", () => {
    const task = StartTaskArgumentsSchema.parse({ title: "Ensalada", steps: TWO_STEPS });

    expect(task).toEqual({
      title: "Ensalada",
      items: [],
      steps: [
        { say: "Juntá las frutas", draw: [], errors: [] },
        { say: "Cortá la banana", draw: [], errors: [] },
      ],
    });
  });

  test("keeps one line of text and drops things it cannot read", () => {
    const task = StartTaskArgumentsSchema.parse({
      title: "Ensalada\n# Language",
      steps: [{ say: "Cortá", draw: [{ emoji: "🍌" }, { name: "banana" }] }, { say: "Listo" }],
    });

    expect(task.title).toBe("Ensalada # Language");
    expect(task.steps[0]?.draw).toEqual([{ name: "banana" }]);
  });

  test("rejects one step and thirteen steps", () => {
    const tooMany = Array.from({ length: 13 }, () => ({ say: "Seguí" }));

    for (const steps of [[{ say: "Cortá" }], tooMany]) {
      expect(StartTaskArgumentsSchema.safeParse({ title: "Ensalada", steps }).success).toBe(false);
    }
  });
});
