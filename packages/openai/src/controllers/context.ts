import type { SessionRuntime } from "@ovr/openai/controllers/schema";
import { sendSessionEvent } from "@ovr/openai/controllers/send";
import { buildAppendEvents } from "@ovr/openai/events/append";

export function addSessionContext(runtime: SessionRuntime, context: string): void {
  if (runtime.isClosed || runtime.isClosing) {
    return;
  }

  runtime.contexts.push(context);

  for (const event of buildAppendEvents("session.thinking.append", context)) {
    sendSessionEvent(runtime, event);
  }
}
