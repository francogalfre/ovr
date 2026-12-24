import {
  TARGET_SAY_WORDS,
  MAXIMUM_STEP_THING_COUNT,
  MAXIMUM_TASK_ITEM_COUNT,
  MAXIMUM_TASK_STEP_COUNT,
  MINIMUM_TASK_STEP_COUNT,
} from "@ovr/contracts/guide/limits";
import { DIRECTIONS, MOVEMENTS } from "@ovr/contracts/hands/limits";
import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const START_TASK_TOOL_NAME = "start_task";

export const NEXT_STEP_TOOL_NAME = "next_step";

export const CHECK_STEP_TOOL_NAME = "check_step";

export const TASK_MOVES = ["next", "back", "repeat", "stop"] as const;

export const START_TASK_TOOL_DEFINITION: LiveToolDefinition = {
  name: START_TASK_TOOL_NAME,
  description:
    "Start a step by step task such as a recipe or an assembly, from your own knowledge or from what you see. Send every step in order, at least two. It replaces the task in progress and returns step 1.",
  parameters: {
    type: "object",
    properties: {
      title: { type: "string", description: "Short name in the user's language" },
      items: {
        type: "array",
        maxItems: MAXIMUM_TASK_ITEM_COUNT,
        items: { type: "string" },
        description: "Ingredients, parts or tools needed",
      },
      steps: {
        type: "array",
        minItems: MINIMUM_TASK_STEP_COUNT,
        maxItems: MAXIMUM_TASK_STEP_COUNT,
        items: {
          type: "object",
          properties: {
            say: {
              type: "string",
              description: `The instruction, at most ${TARGET_SAY_WORDS} words`,
            },
            success: {
              type: "string",
              description: "What the camera shows when the step is done",
            },
            draw: {
              type: "array",
              maxItems: MAXIMUM_STEP_THING_COUNT,
              description:
                "Things this step needs, drawn when the step starts. Send at least one on every step",
              items: {
                type: "object",
                properties: {
                  name: { type: "string", description: "Short visual name" },
                  emoji: {
                    type: "string",
                    description:
                      "The exact emoji of the thing, to show a picture. Leave it out to mark the real object on camera",
                  },
                  movement: {
                    type: "string",
                    enum: [...MOVEMENTS],
                    description: "Hands on the real thing show this physical action",
                  },
                  direction: {
                    type: "string",
                    enum: [...DIRECTIONS],
                    description: "clockwise or counterclockwise for turn and screw",
                  },
                },
                required: ["name"],
              },
            },
          },
          required: ["say"],
        },
      },
    },
    required: ["title", "steps"],
  },
};

export const NEXT_STEP_TOOL_DEFINITION: LiveToolDefinition = {
  name: NEXT_STEP_TOOL_NAME,
  description:
    "Move through the task in progress and get the step to say. Use next for a step without doneWhen that is done, or when the user insists after check_step did not pass. Use back for the previous step, repeat to draw the current one again and stop to end the task.",
  parameters: {
    type: "object",
    properties: {
      go: { type: "string", enum: [...TASK_MOVES], description: "next by default" },
      from: { type: "integer", description: "Step number you are on, required for next and back" },
    },
  },
};

export const CHECK_STEP_TOOL_DEFINITION: LiveToolDefinition = {
  name: CHECK_STEP_TOOL_NAME,
  description:
    "Check on a fresh camera frame whether the current step is done. Use it when the step has doneWhen and the user asks if it is right, says it is done, or you see it is. A pass moves to the next step by itself.",
  parameters: {
    type: "object",
    properties: {
      from: { type: "integer", description: "Step number you are on" },
    },
    required: ["from"],
  },
};
