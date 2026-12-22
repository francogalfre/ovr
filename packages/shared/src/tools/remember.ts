import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import {
  MAXIMUM_FACT_LENGTH,
  MEMORY_HANDS,
  MEMORY_LEVELS,
  MEMORY_UNITS,
} from "@ovr/contracts/memory/limits";

export const REMEMBER_TOOL_NAME = "remember";

export const REMEMBER_TOOL_DEFINITION: LiveToolDefinition = {
  name: REMEMBER_TOOL_NAME,
  description:
    "Remember a short fact the user states about themselves or asks you to remember. Never health, documents, passwords or data of other people.",
  parameters: {
    type: "object",
    properties: {
      fact: {
        type: "string",
        maxLength: MAXIMUM_FACT_LENGTH,
        description: `One short sentence, at most ${MAXIMUM_FACT_LENGTH} characters`,
      },
      level: { type: "string", enum: [...MEMORY_LEVELS], description: "Experience with tasks" },
      hand: { type: "string", enum: [...MEMORY_HANDS], description: "Dominant hand" },
      units: { type: "string", enum: [...MEMORY_UNITS], description: "Preferred units" },
    },
    required: ["fact"],
  },
};
