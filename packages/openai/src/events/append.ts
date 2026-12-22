import type { JsonObject } from "@ovr/contracts/live/contract";
import type { AppendEventType } from "@ovr/openai/events/schema";
import { OPENAI_APPEND_CHARACTER_LIMIT } from "@ovr/openai/limits";

const APPEND_PART_PATTERN = new RegExp(
  `[\\s\\S]{1,${OPENAI_APPEND_CHARACTER_LIMIT}}(?=\\s|$)|[\\s\\S]{1,${OPENAI_APPEND_CHARACTER_LIMIT}}`,
  "gu",
);

export function buildAppendEvents(type: AppendEventType, content: string): JsonObject[] {
  const parts = content.match(APPEND_PART_PATTERN) ?? [];

  return parts.map((part) => ({
    type,
    event_id: crypto.randomUUID(),
    delegation_id: null,
    content: part,
  }));
}
