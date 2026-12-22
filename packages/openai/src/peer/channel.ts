import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { Logger } from "@ovr/observability/schema";

const MessageTextSchema = z.string().min(1);

export function sendChannelEvent(channel: RTCDataChannel, event: JsonObject, logger: Logger): void {
  if (channel.readyState !== "open") {
    return;
  }

  try {
    channel.send(JSON.stringify(event));
  } catch (error) {
    logger.warn("openai.send.failed", { message: error instanceof Error ? error.message : "" });
  }
}

export function readMessageText(event: MessageEvent): string | null {
  const parsed = MessageTextSchema.safeParse(event.data);

  return parsed.success ? parsed.data : null;
}
