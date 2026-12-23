import {
  MAXIMUM_FIND_DESCRIPTION_LENGTH,
  MAXIMUM_FIND_NAME_LENGTH,
  MAXIMUM_FIND_THING_COUNT,
} from "@ovr/contracts/find/limits";
import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const FIND_TOOL_NAME = "find";

export const FIND_TOOL_DEFINITION: LiveToolDefinition = {
  name: FIND_TOOL_NAME,
  description:
    "Look for an object while the user pans the camera, and mark it when it appears. First look at the current picture: if the object is in it, use overlay. Use find only when it is not in view, and ask the user to pan slowly before calling it. One call looks for about ten seconds. Say it is found only when the answer says found.",
  parameters: {
    type: "object",
    properties: {
      things: {
        type: "array",
        minItems: 1,
        maxItems: MAXIMUM_FIND_THING_COUNT,
        description: "What to look for. The first one that appears ends the search",
        items: {
          type: "object",
          properties: {
            name: {
              type: "string",
              maxLength: MAXIMUM_FIND_NAME_LENGTH,
              description: "Short visual name, such as 'keys'",
            },
            description: {
              type: "string",
              maxLength: MAXIMUM_FIND_DESCRIPTION_LENGTH,
              description: "What tells it apart from similar things, such as 'red keychain'",
            },
          },
          required: ["name"],
        },
      },
    },
    required: ["things"],
  },
};
