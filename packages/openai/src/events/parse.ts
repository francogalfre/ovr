import { ServerEventSchema } from "@ovr/openai/events/schema";
import type { ServerEvent } from "@ovr/openai/events/schema";

export function parseServerEvent(text: string): ServerEvent | null {
  try {
    const parsed = ServerEventSchema.safeParse(JSON.parse(text));

    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
