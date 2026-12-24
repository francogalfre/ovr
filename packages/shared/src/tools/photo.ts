import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const READ_PHOTO_TOOL_NAME = "read_photo";

export const READ_PHOTO_TOOL_DEFINITION: LiveToolDefinition = {
  name: READ_PHOTO_TOOL_NAME,
  description:
    "Read what the camera shows right now, a manual page, a recipe or things on a table, and start it as a step by step task. Call it as soon as the user shows one of them or says read this. It takes a sharper picture than the one you see, so never ask to come closer before calling it. If a task is running, ask the user first and send replace.",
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
