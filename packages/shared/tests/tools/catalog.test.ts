import { describe, expect, test } from "bun:test";

import { z } from "zod";

import { OVR_TOOL_DEFINITIONS } from "@ovr/shared/tools/catalog";

const ObjectParametersSchema = z.object({
  type: z.literal("object"),
  properties: z.record(z.string(), z.unknown()),
  required: z.array(z.string()).optional(),
});

describe("tool catalog", () => {
  test("offers overlay, find, sketch, diagram, object, room, hands, clear, remember and the task tools with unique names", () => {
    const names = OVR_TOOL_DEFINITIONS.map((tool) => tool.name);

    expect(names).toEqual([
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
    expect(new Set(names).size).toBe(names.length);
  });

  for (const tool of OVR_TOOL_DEFINITIONS) {
    test(`${tool.name} declares a valid object schema`, () => {
      const parameters = ObjectParametersSchema.parse(tool.parameters);

      for (const name of parameters.required ?? []) {
        expect(Object.keys(parameters.properties)).toContain(name);
      }
    });
  }
});
