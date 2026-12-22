import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const READ_PHOTO_TOOL_NAME = "read_photo";

export const READ_PHOTO_TOOL_DEFINITION: LiveToolDefinition = {
  name: READ_PHOTO_TOOL_NAME,
  description:
    "Read what the camera shows right now, a manual page, a recipe or things on a table, and start it as a step by step task. Use it when the user shows one of them. If a task is running, ask the user first and send replace.",
  parameters: {
    type: "object",
    properties: {
      goal: {
        type: "string",
        description: "What the user wants to do with it, in their words. Leave it out if unsaid",
      },
      replace: {
        type: "boolean",
        description: "True only when the user agreed to drop the task in progress",
      },
    },
  },
};
