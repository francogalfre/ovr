import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { FIGURE_COLORS } from "@ovr/contracts/overlay/figures";
import { NORMALIZED_COORDINATE_MAXIMUM } from "@ovr/contracts/overlay/limits";
import {
  MAXIMUM_DRAWING_COUNT,
  MAXIMUM_SUBJECT_LENGTH,
  SKETCH_PLACEMENTS,
  SKETCH_SIZES,
} from "@ovr/contracts/sketch/schema";

export const SKETCH_TOOL_NAME = "sketch";

const COORDINATE_PARAMETERS = {
  type: "number",
  minimum: 0,
  maximum: NORMALIZED_COORDINATE_MAXIMUM,
};

export const SKETCH_TOOL_DEFINITION: LiveToolDefinition = {
  name: SKETCH_TOOL_NAME,
  description:
    "Draw things you can see from an idea on top of the camera image: objects, ingredients, animals or scenes. Use object when the user asks for 3D, or the volume or another side matters. Use sketch for everything else. Never diagrams, boxes, arrows or text: use the diagram tool. Put every thing of one request in one call, one entry per thing in drawings. A call without at replaces the previous diagram and every sketch not placed with at, so send everything that should be visible. A drawing with an emoji appears at once, any other takes a few seconds.",
  parameters: {
    type: "object",
    properties: {
      drawings: {
        type: "array",
        minItems: 1,
        maxItems: MAXIMUM_DRAWING_COUNT,
        items: {
          type: "object",
          properties: {
            subject: {
              type: "string",
              maxLength: MAXIMUM_SUBJECT_LENGTH,
              description:
                "What to draw, how it is seen and its color when it matters, such as 'half a red onion from the front'",
            },
            emoji: {
              type: "string",
              description:
                "The single emoji that is exactly this thing, such as 🍅 for a tomato or 🪛 for a screwdriver. It brings a ready drawing. Leave it out when no emoji is exactly it, or when the view, the part or the state matters",
            },
            color: {
              type: "string",
              enum: [...FIGURE_COLORS],
              description: "Ink for a drawing with an emoji, white by default",
            },
            label: {
              type: "string",
              description: "Short name written under the drawing, in the user's language",
            },
          },
          required: ["subject"],
        },
      },
      placement: {
        type: "string",
        enum: [...SKETCH_PLACEMENTS],
        description: "Part of the screen for the drawings, center by default",
      },
      at: {
        type: "object",
        properties: { x: COORDINATE_PARAMETERS, y: COORDINATE_PARAMETERS },
        required: ["x", "y"],
        description:
          "Center the drawings on this spot of the camera image, from 0 to 1000. Use it for a spot the user points at. It wins over placement. On a supported phone, a drawing put here stays in the room",
      },
      size: {
        type: "string",
        enum: [...SKETCH_SIZES],
        description: "Size of the drawings, medium by default",
      },
    },
    required: ["drawings"],
  },
};
