import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";

const JsonRecordSchema = z.record(z.string(), z.json());

export type OpenAIPayload = JsonObject;

export function parseOpenAIPayload(data: string): OpenAIPayload | null {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return null;
  }

  const parsed = JsonRecordSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function readString(payload: OpenAIPayload, key: string): string | null {
  const parsed = z.string().safeParse(payload[key]);
  return parsed.success ? parsed.data : null;
}

export function readNumber(payload: OpenAIPayload, key: string): number | null {
  const parsed = z.number().safeParse(payload[key]);
  return parsed.success ? parsed.data : null;
}

export function readRecord(payload: OpenAIPayload, key: string): OpenAIPayload | null {
  const parsed = JsonRecordSchema.safeParse(payload[key]);
  return parsed.success ? parsed.data : null;
}
export function readMessageText(event: MessageEvent): string | null {
  const parsed = z.string().safeParse(event.data);
  return parsed.success ? parsed.data : null;
}
