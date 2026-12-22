import type { JsonObject } from "@ovr/contracts/live/contract";
import { MAXIMUM_STROKE_COUNT, MAXIMUM_STROKE_POINT_COUNT } from "@ovr/contracts/sketch/schema";

export const SKETCH_RESPONSE_NAME = "sketch_answer";

export const SKETCH_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    strokes: {
      type: "array",
      minItems: 1,
      maxItems: MAXIMUM_STROKE_COUNT,
      items: {
        type: "object",
        properties: {
          points: {
            type: "array",
            minItems: 2,
            maxItems: MAXIMUM_STROKE_POINT_COUNT,
            items: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
          },
          isClosed: { type: "boolean" },
          isSmooth: { type: "boolean" },
        },
        required: ["points", "isClosed", "isSmooth"],
        additionalProperties: false,
      },
    },
  },
  required: ["strokes"],
  additionalProperties: false,
};
