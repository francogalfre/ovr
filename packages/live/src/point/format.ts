import type { JsonObject } from "@ovr/contracts/live/contract";
import { MAXIMUM_OUTLINE_POINT_COUNT } from "@ovr/contracts/point/limits";

export const POINT_RESPONSE_NAME = "point_answer";

const FOUND_PROPERTIES = {
  label: { type: "string" },
  point: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
  box: { type: "array", items: { type: "number" }, minItems: 4, maxItems: 4 },
  confidence: { type: "number", minimum: 0, maximum: 1 },
};

const OUTLINE_PROPERTY = {
  type: "array",
  items: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
  maxItems: MAXIMUM_OUTLINE_POINT_COUNT,
};

function buildResponseSchema(properties: JsonObject): JsonObject {
  return {
    type: "object",
    properties: {
      found: {
        type: "array",
        items: {
          type: "object",
          properties,
          required: Object.keys(properties),
          additionalProperties: false,
        },
      },
    },
    required: ["found"],
    additionalProperties: false,
  };
}

export const POINT_RESPONSE_SCHEMA = buildResponseSchema(FOUND_PROPERTIES);

export const OUTLINE_RESPONSE_SCHEMA = buildResponseSchema({
  ...FOUND_PROPERTIES,
  ["outline"]: OUTLINE_PROPERTY,
});
