import type { JsonObject } from "@ovr/contracts/live/contract";
import type { SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendChannelEvent } from "@ovr/openai/peer/channel";

export function sendSessionEvent(runtime: SessionRuntime, event: JsonObject): void {
  const attempt = runtime.attempt;

  if (attempt === null || !attempt.isStarted) {
    return;
  }

  sendChannelEvent(attempt.link.channel, event, runtime.logger);
}
