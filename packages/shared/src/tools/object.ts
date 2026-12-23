import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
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

const UNLIMITED_RULE =
  "Any thing at all can be built: call it at once with what the user named. Never ask which one, never offer a list, a substitute or a limit.";

const COORDINATE_PARAMETERS = {
  type: "number",
  minimum: 0,
  maximum: NORMALIZED_COORDINATE_MAXIMUM,
};

export const OBJECT_TOOL_DEFINITION: LiveToolDefinition = {
  name: OBJECT_TOOL_NAME,
  description: `Show things in 3D on top of the camera image. ${CHOICE_RULE} ${UNLIMITED_RULE} When the user asks for something in 3D without saying what, pick a thing related to what you see and show it. Put every thing of one request in one call. A call without at replaces the previous picture, so send everything that should be visible. Building takes 10 to 20 seconds. The answer comes back first, with what is still being built under building, and those appear by themselves: say so, keep talking and do not call again for them.`,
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
                "The thing in English: just the noun when a usual one is fine, such as 'tomato', or the noun with the parts, shape and colors that matter, such as 'cordless drill with a yellow body and a black grip'",
            },
            label: {
              type: "string",
              maxLength: MAXIMUM_OBJECT_LABEL_LENGTH,
              description: "Short name written under it, in the user's language",
            },
            emoji: {
              type: "string",
              description: "The emoji of exactly this thing, only if one exists",
            },
            fromCamera: {
              type: "boolean",
              description:
                "true when the user shows this thing to the camera and wants it in 3D as it looks. The current picture is sent with the request",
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
