import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import {
  MAXIMUM_OVERLAY_ITEM_COUNT,
  MINIMUM_OVERLAY_ITEM_COUNT,
} from "@ovr/contracts/overlay/limits";

export const OVERLAY_TOOL_DEFINITION: LiveToolDefinition = {
  name: "overlay",
  description:
    "Draw marks on the camera image. Use short visual targets such as 'the short screw' or 'the left panel'. Use one item per mark. Say in a few words what each mark draws.",
  parameters: {
    type: "object",
    properties: {
      items: {
        type: "array",
        minItems: MINIMUM_OVERLAY_ITEM_COUNT,
        maxItems: MAXIMUM_OVERLAY_ITEM_COUNT,
        items: {
          type: "object",
          properties: {
            kind: {
              type: "string",
              enum: ["ring", "arrow", "box", "label"],
              description: "ring circles, arrow points, box frames, label writes text",
            },
            target: {
              type: "string",
              description: "Short visual target, such as 'the short screw'",
            },
            to: {
              type: "string",
              description: "Short visual target the arrow points to. Required for an arrow",
            },
            text: {
              type: "string",
              description: "Short text the label shows. Required for a label",
            },
            style: {
              type: "string",
              enum: ["normal", "error"],
              description: "Use error to mark a problem",
            },
          },
          required: ["kind", "target"],
        },
      },
    },
    required: ["items"],
  },
};
