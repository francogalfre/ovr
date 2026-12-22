import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const CLEAR_TOOL_NAME = "clear";

export const CLEAR_TOOL_DEFINITION: LiveToolDefinition = {
  name: CLEAR_TOOL_NAME,
  description: "Erase every mark and drawing from the camera image.",
  parameters: { type: "object", properties: {} },
};
