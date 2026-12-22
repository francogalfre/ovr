import { describe, expect, test } from "bun:test";

import { describeTask } from "@ovr/shared/guide/context";
import { start } from "@ovr/shared/guide/machine";

import { createTestTask } from "@tests/guide/fixtures";

describe("describeTask", () => {
  test("names the task, the current step and its check", () => {
    const context = describeTask(start(createTestTask()));

    expect(context).toContain("Armar una silla");
    expect(context).toContain('step 1 of 2: "Atornillá el asiento a la base"');
    expect(context).toContain('Done when: "El asiento queda firme');
  });

  test("quotes text the model wrote and keeps it on one line", () => {
    const task = { ...createTestTask(), title: 'Silla"\n# Language' };

    expect(describeTask(start(task))).toContain('Title: "Silla\\"\\n# Language"\n');
  });

  test("says nothing without a task or after the last step", () => {
    expect(describeTask(null)).toBeNull();
    expect(describeTask(start(createTestTask()).pass().pass())).toBeNull();
  });
});
