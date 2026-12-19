import type {
  LogContext,
  LogFields,
  LogSink,
  ObservabilityRecord,
} from "@ovr/observability/schema";

export type LineWriter = {
  writeLine: (line: string) => void;
};

export function formatRecord(record: ObservabilityRecord): string {
  const prefix = `[${record.scope}]`;
  const elapsed = `+${record.elapsedInMilliseconds}ms`;
  const context = formatContext(record.context);
  const fields = formatFields(record.fields);

  if (record.kind === "log") {
    const parts = [prefix, elapsed, record.level.toUpperCase(), record.event];

    if (context !== "") {
      parts.push(context);
    }

    if (fields !== "") {
      parts.push(fields);
    }

    return parts.join(" ");
  }

  const parts = [
    prefix,
    elapsed,
    "SPAN",
    record.name,
    `${record.elapsedInMilliseconds}ms`,
    record.phase === "start" ? "START" : record.status.toUpperCase(),
    `span=${record.spanId}`,
  ];

  if (record.parentSpanId !== null) {
    parts.push(`parent=${record.parentSpanId}`);
  }

  if (context !== "") {
    parts.push(context);
  }

  if (fields !== "") {
    parts.push(fields);
  }

  return parts.join(" ");
}

function formatContext(context: LogContext): string {
  const parts: string[] = [];

  if (context.traceId !== null) {
    parts.push(`trace=${context.traceId}`);
  }

  if (context.sessionId !== null) {
    parts.push(`session=${context.sessionId}`);
  }

  if (context.callId !== null) {
    parts.push(`call=${context.callId}`);
  }

  return parts.join(" ");
}

function formatFields(fields: LogFields): string {
  try {
    const serialized = JSON.stringify(fields);

    if (serialized === undefined || serialized === "{}") {
      return "";
    }

    return serialized;
  } catch {
    return "[unserializable]";
  }
}

export function createConsoleSink(writer: LineWriter): LogSink {
  return {
    write(record) {
      try {
        writer.writeLine(formatRecord(record));
      } catch {
        return;
      }
    },
  };
}
