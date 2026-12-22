import type { JsonObject } from "@ovr/contracts/live/contract";
import { CHECK_DECISIONS } from "@ovr/live/check/schema";

export const CHECK_RESPONSE_NAME = "step_check_answer";

const COORDINATE_LIST = { type: "array", items: { type: "number" } };

const CHECK_PROPERTIES = {
  decision: { type: "string", enum: [...CHECK_DECISIONS] },
  confidence: { type: "number", minimum: 0, maximum: 1 },
  errorId: { type: "string" },
  explanation: { type: "string" },
  label: { type: "string" },
  point: { ...COORDINATE_LIST, maxItems: 2 },
  box: { ...COORDINATE_LIST, maxItems: 4 },
};

export const CHECK_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: CHECK_PROPERTIES,
  required: Object.keys(CHECK_PROPERTIES),
  additionalProperties: false,
};
