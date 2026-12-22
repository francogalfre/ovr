import type { JsonObject } from "@ovr/contracts/live/contract";
import { PHOTO_CONFIDENCES, PHOTO_KINDS, PHOTO_PROBLEMS } from "@ovr/live/photo/schema";

export const PHOTO_RESPONSE_NAME = "photo_task_answer";

const TEXT = { type: "string" };

const CONFIDENCE = { type: "string", enum: [...PHOTO_CONFIDENCES] };

const ITEM = buildObject({
  name: TEXT,
  count: { type: "integer" },
  emoji: TEXT,
  confidence: CONFIDENCE,
});

const STEP = buildObject({
  say: TEXT,
  success: TEXT,
  items: { type: "array", items: { type: "integer" } },
  confidence: CONFIDENCE,
});

export const PHOTO_RESPONSE_SCHEMA: JsonObject = buildObject({
  kind: { type: "string", enum: [...PHOTO_KINDS] },
  problem: { type: "string", enum: [...PHOTO_PROBLEMS] },
  title: TEXT,
  grouped: { type: "boolean" },
  items: { type: "array", items: ITEM },
  steps: { type: "array", items: STEP },
});

function buildObject(properties: JsonObject): JsonObject {
  return {
    type: "object",
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}
