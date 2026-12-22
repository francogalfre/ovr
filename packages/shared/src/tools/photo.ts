import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const READ_PHOTO_TOOL_NAME = "read_photo";

export const READ_PHOTO_TOOL_DEFINITION: LiveToolDefinition = {
  name: READ_PHOTO_TOOL_NAME,
  description:
    "Read what the camera shows right now, a manual page, a recipe or things on a table, and start it as a step by step task. Use it when the user shows one of them. It replaces the task in progress, so ask first if one is running.",
  parameters: {
    type: "object",
    properties: {
      goal: {
        type: "string",
        description: "What the user wants to do with it, in their words. Leave it out if unsaid",
      },
    },
  },
};
