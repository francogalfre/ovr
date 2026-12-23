import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { MAXIMUM_OBJECT_NAME_LENGTH, MAXIMUM_TARGET_LENGTH } from "@ovr/contracts/object/schema";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";

export const ROOM_TOOL_NAME = "room";

const COORDINATE_PARAMETERS = {
  type: "number",
  minimum: 0,
  maximum: NORMALIZED_COORDINATE_MAXIMUM,
};

export const ROOM_TOOL_DEFINITION: LiveToolDefinition = {
  name: ROOM_TOOL_NAME,
  description:
    "Move or remove one 3D thing that stays in the room. It only works while the user has room mode on.",
  parameters: {
    type: "object",
    properties: {
      action: { type: "string", enum: ["move", "remove"] },
      name: {
        type: "string",
        maxLength: MAXIMUM_OBJECT_NAME_LENGTH,
        description: "The name or label of the thing, as it was shown",
      },
      target: {
        type: "string",
        maxLength: MAXIMUM_TARGET_LENGTH,
        description: "Move it next to this thing the camera sees",
      },
      at: {
        type: "object",
        properties: { x: COORDINATE_PARAMETERS, y: COORDINATE_PARAMETERS },
        required: ["x", "y"],
        description: "Move it to this spot of the camera image, from 0 to 1000",
      },
    },
    required: ["action", "name"],
  },
};
