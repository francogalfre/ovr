import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { MAXIMUM_SUBJECT_LENGTH, SKETCH_PLACEMENTS } from "@ovr/contracts/sketch/schema";

export const SKETCH_TOOL_NAME = "sketch";

export const SKETCH_TOOL_DEFINITION: LiveToolDefinition = {
  name: SKETCH_TOOL_NAME,
  description:
    "Draw one object from an idea on top of the camera image, such as an onion, a wrench or a cat. Use it when the user asks for a drawing of something the camera does not show. It takes a few seconds.",
  parameters: {
    type: "object",
    properties: {
      subject: {
        type: "string",
        maxLength: MAXIMUM_SUBJECT_LENGTH,
        description:
          "The object to draw and how it is seen, such as 'half an onion from the front'",
      },
      placement: {
        type: "string",
        enum: [...SKETCH_PLACEMENTS],
        description: "Where the drawing goes on the image, center by default",
      },
    },
    required: ["subject"],
  },
};
