import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { MAXIMUM_OBJECT_NAME_LENGTH, MAXIMUM_TARGET_LENGTH } from "@ovr/contracts/object/schema";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import {
  DEFAULT_RESIZE_FACTOR,
  MAXIMUM_RESIZE_FACTOR,
  MINIMUM_RESIZE_FACTOR,
} from "@ovr/contracts/room/schema";

export const ROOM_TOOL_NAME = "room";

const COORDINATE_PARAMETERS = {
  type: "number",
  minimum: 0,
  maximum: NORMALIZED_COORDINATE_MAXIMUM,
};

export const ROOM_TOOL_DEFINITION: LiveToolDefinition = {
  name: ROOM_TOOL_NAME,
  description:
    "Move, resize or remove one 3D thing that stays in the room. Resize with factor 1.25 for a little bigger, 0.8 for a little smaller. It only works while the user has room mode on.",
  parameters: {
    type: "object",
    properties: {
      action: { type: "string", enum: ["move", "remove", "resize"] },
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
      factor: {
        type: "number",
        minimum: MINIMUM_RESIZE_FACTOR,
        maximum: MAXIMUM_RESIZE_FACTOR,
        description: `Resize multiplier, ${DEFAULT_RESIZE_FACTOR} by default. Use 1.25 for bigger and 0.8 for smaller`,
      },
    },
    required: ["action", "name"],
  },
};
