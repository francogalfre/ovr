import type { JsonObject } from "@ovr/contracts/live/contract";
import { FIGURE_COLORS } from "@ovr/contracts/overlay/figures";

export const SKETCH_RESPONSE_NAME = "sketch_answer";

export const SKETCH_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    drawings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          index: { type: "integer" },
          strokes: {
            type: "array",
            items: {
              type: "object",
              properties: {
                path: { type: "string" },
                color: { type: "string", enum: [...FIGURE_COLORS] },
              },
              required: ["path", "color"],
              additionalProperties: false,
            },
          },
        },
        required: ["index", "strokes"],
        additionalProperties: false,
      },
    },
  },
  required: ["drawings"],
  additionalProperties: false,
};
