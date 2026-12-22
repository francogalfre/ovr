import type {
  ServerEvent,
  ServerEventHandlers,
  TranscriptFragment,
} from "@ovr/openai/events/schema";

export function dispatchServerEvent(event: ServerEvent, handlers: ServerEventHandlers): void {
  switch (event.type) {
    case "session.started":
      handlers.started();
      return;
    case "session.input_transcript.delta":
      handlers.transcript(buildFragment("user", event));
      return;
    case "session.output_transcript.delta":
      handlers.transcript(buildFragment("model", event));
      return;
    case "session.usage.updated":
      handlers.usage(event.usage.seconds);
      return;
    case "session.closed":
      if (event.usage !== undefined) {
        handlers.usage(event.usage.seconds);
      }

      handlers.closed(event.reason ?? "unknown");
      return;
    case "error":
      handlers.failure({
        code: event.error.code ?? "unknown_error",
        message: event.error.message ?? "",
      });
      return;
    case "response.event":
      handlers.response(event.delegation_id ?? "", event.event);
      return;
    case "session.delegation.created":
      handlers.delegation();
  }
}

function buildFragment(
  source: TranscriptFragment["source"],
  event: Extract<ServerEvent, { delta: string }>,
): TranscriptFragment {
  return {
    source,
    delta: event.delta,
    startInMilliseconds: event.start_ms,
    endInMilliseconds: event.end_ms,
  };
}
