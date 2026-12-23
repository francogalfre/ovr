import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { OBJECT_MODELS } from "@ovr/contracts/object/models";
import {
  MAXIMUM_OBJECT_COUNT,
  MAXIMUM_OBJECT_LABEL_LENGTH,
  MAXIMUM_OBJECT_NAME_LENGTH,
  MAXIMUM_TARGET_LENGTH,
} from "@ovr/contracts/object/schema";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import {
  MAXIMUM_SIZE_IN_CENTIMETERS,
  MINIMUM_SIZE_IN_CENTIMETERS,
} from "@ovr/contracts/room/schema";
import { SKETCH_PLACEMENTS, SKETCH_SIZES } from "@ovr/contracts/sketch/schema";

export const OBJECT_TOOL_NAME = "object";

const CHOICE_RULE =
  "Use object when the user asks for 3D, or the volume or another side matters. Use sketch for everything else.";

const COORDINATE_PARAMETERS = {
  type: "number",
  minimum: 0,
  maximum: NORMALIZED_COORDINATE_MAXIMUM,
};

export const OBJECT_TOOL_DEFINITION: LiveToolDefinition = {
  name: OBJECT_TOOL_NAME,
  description: `Show things in 3D on top of the camera image. ${CHOICE_RULE} Put every thing of one request in one call. A call without at replaces the previous picture, so send everything that should be visible. A thing with one of the listed emojis appears at once, any other is built from simple solids in a few seconds.`,
  parameters: {
    type: "object",
    properties: {
      objects: {
        type: "array",
        minItems: 1,
        maxItems: MAXIMUM_OBJECT_COUNT,
        items: {
          type: "object",
          properties: {
            name: {
              type: "string",
              maxLength: MAXIMUM_OBJECT_NAME_LENGTH,
              description:
                "What the thing is, with the parts and colors that matter, such as 'a flat screwdriver with a yellow handle'",
            },
            emoji: {
              type: "string",
              description: `The emoji of a ready model, only when it is exactly this thing: ${Object.keys(OBJECT_MODELS).join("")}`,
            },
            label: {
              type: "string",
              maxLength: MAXIMUM_OBJECT_LABEL_LENGTH,
              description: "Short name written under it, in the user's language",
            },
            centimeters: {
              type: "number",
              minimum: MINIMUM_SIZE_IN_CENTIMETERS,
              maximum: MAXIMUM_SIZE_IN_CENTIMETERS,
              description:
                "Approximate real size of its longest side, used when it stays in the room",
            },
            target: {
              type: "string",
              maxLength: MAXIMUM_TARGET_LENGTH,
              description:
                "A thing the camera sees. The object appears above it and follows it. Leave it out for a place on screen",
            },
          },
          required: ["name"],
        },
      },
      placement: {
        type: "string",
        enum: [...SKETCH_PLACEMENTS],
        description: "Part of the screen for the objects, center by default",
      },
      at: {
        type: "object",
        properties: { x: COORDINATE_PARAMETERS, y: COORDINATE_PARAMETERS },
        required: ["x", "y"],
        description:
          "Center the objects on this spot of the camera image, from 0 to 1000. It wins over placement",
      },
      size: {
        type: "string",
        enum: [...SKETCH_SIZES],
        description: "Size of the objects, medium by default",
      },
    },
    required: ["objects"],
  },
};
