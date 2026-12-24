import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import {
  MAXIMUM_DIAGRAM_LINK_COUNT,
  MAXIMUM_DIAGRAM_NODE_COUNT,
  MAXIMUM_DIAGRAM_TITLE_LENGTH,
  MAXIMUM_LINK_LABEL_LENGTH,
  MAXIMUM_NODE_DETAIL_LENGTH,
  MAXIMUM_NODE_LABEL_LENGTH,
  MINIMUM_DIAGRAM_NODE_COUNT,
} from "@ovr/contracts/diagram/limits";
import { SKETCH_PLACEMENTS } from "@ovr/contracts/sketch/schema";

export const DIAGRAM_TOOL_NAME = "diagram";

export const DIAGRAM_TOOL_DEFINITION: LiveToolDefinition = {
  name: DIAGRAM_TOOL_NAME,
  description:
    "Show a diagram of boxes and arrows on screen at once: processes, systems, steps, comparisons and how something works. Send the boxes and the links between them, the layout is automatic. Steps, cycles and flows always need links, one from each box to the next. It replaces the previous diagram and every sketch not placed with at. To change the picture, call it again with everything that should be visible.",
  parameters: {
    type: "object",
    properties: {
      title: {
        type: "string",
        maxLength: MAXIMUM_DIAGRAM_TITLE_LENGTH,
        description: "Short title in the user's language",
      },
      placement: {
        type: "string",
        enum: [...SKETCH_PLACEMENTS],
        description:
          "Side of the screen, center by default. When the user points at a spot, the side where the finger is",
      },
      nodes: {
        type: "array",
        minItems: MINIMUM_DIAGRAM_NODE_COUNT,
        maxItems: MAXIMUM_DIAGRAM_NODE_COUNT,
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "Short unique id that links refer to" },
            label: {
              type: "string",
              maxLength: MAXIMUM_NODE_LABEL_LENGTH,
              description: "Name of the box, in the user's language",
            },
            detail: {
              type: "string",
              maxLength: MAXIMUM_NODE_DETAIL_LENGTH,
              description: "What this piece does, in a few words",
            },
          },
          required: ["id", "label"],
        },
      },
      links: {
        type: "array",
        description:
          "Arrows between boxes. Send an empty list only for a plain comparison. In a cycle, link the last box to the first",
        maxItems: MAXIMUM_DIAGRAM_LINK_COUNT,
        items: {
          type: "object",
          properties: {
            from: { type: "string", description: "Id of the box the arrow leaves" },
            to: { type: "string", description: "Id of the box the arrow points to" },
            label: {
              type: "string",
              maxLength: MAXIMUM_LINK_LABEL_LENGTH,
              description: "What passes or happens, when it is not obvious",
            },
          },
          required: ["from", "to"],
        },
      },
    },
    required: ["nodes", "links"],
  },
};
