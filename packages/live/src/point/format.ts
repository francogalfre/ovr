import type { JsonObject } from "@ovr/contracts/live/contract";

export const POINT_RESPONSE_NAME = "point_answer";

export const POINT_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    found: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          point: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
          box: { type: "array", items: { type: "number" }, minItems: 4, maxItems: 4 },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
        required: ["label", "point", "box", "confidence"],
        additionalProperties: false,
      },
    },
  },
  required: ["found"],
  additionalProperties: false,
};
