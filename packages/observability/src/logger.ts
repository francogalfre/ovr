import type {
  LogContext,
  LogContextPatch,
  LogFields,
  LogLevel,
  LogRecord,
  Logger,
  LogSink,
  Observability,
  ObservabilityOptions,
  ObservabilityRecord,
  Span,
  SpanRecord,
  SpanStatus,
} from "@ovr/observability/schema";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";
import { redactError, redactFields } from "@ovr/observability/redact";

const MINIMUM_SECRET_LENGTH = 4;

function defaultClock(): number {
  return Date.now();
}

function readClock(clock: () => number): number {
  try {
    const now = clock();

    if (Number.isFinite(now)) {
      return now;
    }
  } catch {
    return Date.now();
  }

  return Date.now();
}

function formatTimestamp(timestampInMilliseconds: number): string {
  try {
    return new Date(timestampInMilliseconds).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

function mergeContext(current: LogContext, patch: LogContextPatch): LogContext {
  return {
    traceId: patch.traceId ?? current.traceId,
    sessionId: patch.sessionId ?? current.sessionId,
    callId: patch.callId ?? current.callId,
  };
}

function ignoreLog(): void {}

function ignoreSpan(): void {}

const NOOP_SPAN: Span = {
  isEnabled: false,
  spanId: null,
  end: ignoreSpan,
  fail: ignoreSpan,
  cancel: ignoreSpan,
  event: ignoreSpan,
  diagnostic: ignoreSpan,
  span: () => NOOP_SPAN,
};

function createDisabledLogger(scope: string, context: LogContext): Logger {
  return {
    isEnabled: false,
    isTextEnabled: false,
    scope,
    context,
    log: ignoreLog,
    debug: ignoreLog,
    info: ignoreLog,
    warn: ignoreLog,
    error: ignoreLog,
    diagnostic: ignoreLog,
    span: () => NOOP_SPAN,
    child: (patch) => createDisabledLogger(scope, mergeContext(context, patch)),
    withScope: (nextScope) => createDisabledLogger(nextScope, context),
  };
}

export const NOOP_LOGGER: Logger = createDisabledLogger("disabled", EMPTY_LOG_CONTEXT);

export function createObservability(options: ObservabilityOptions): Observability {
  const isEnabled = options.isEnabled ?? true;
  const isTextEnabled = isEnabled && (options.isTextEnabled ?? true);
  const clock = options.clock ?? defaultClock;
  const sinks: readonly LogSink[] = [...options.sinks];
  const secrets: string[] = (options.secrets ?? []).filter(
    (secret) => secret.length >= MINIMUM_SECRET_LENGTH,
  );
  const startedAtInMilliseconds = readClock(clock);
  let nextSpanNumber = 1;

  function allocateSpanId(): string {
    const spanId = `span-${nextSpanNumber}`;
    nextSpanNumber += 1;
    return spanId;
  }

  function addSecret(secret: string): void {
    if (!isEnabled || secret.length < MINIMUM_SECRET_LENGTH || secrets.includes(secret)) {
      return;
    }

    secrets.push(secret);
  }

  function emit(record: ObservabilityRecord): void {
    for (const sink of sinks) {
      try {
        sink.write(record);
      } catch {
        continue;
      }
    }
  }

  function writeLog(
    scope: string,
    context: LogContext,
    level: LogLevel,
    event: string,
    fields: LogFields,
  ): void {
    if (!isEnabled) {
      return;
    }

    try {
      const timestampInMilliseconds = readClock(clock);
      const record: LogRecord = {
        kind: "log",
        timestamp: formatTimestamp(timestampInMilliseconds),
        elapsedInMilliseconds: Math.max(
          0,
          Math.round(timestampInMilliseconds - startedAtInMilliseconds),
        ),
        level,
        scope,
        event,
        context,
        fields: redactFields(fields, secrets),
      };

      emit(record);
    } catch {
      return;
    }
  }

  function writeDiagnostic(
    scope: string,
    context: LogContext,
    event: string,
    fields: LogFields,
  ): void {
    if (!isTextEnabled) {
      return;
    }

    writeLog(scope, context, "debug", event, fields);
  }

  function createSpan(
    scope: string,
    context: LogContext,
    name: string,
    initialFields: LogFields,
    parentSpanId: string | null,
  ): Span {
    if (!isEnabled) {
      return NOOP_SPAN;
    }

    const spanId = allocateSpanId();
    const startedAt = readClock(clock);
    const startedAtTimestamp = formatTimestamp(startedAt);
    let startingFields: LogFields;

    try {
      startingFields = redactFields(initialFields, secrets);
    } catch {
      startingFields = {};
    }

    try {
      const startRecord: SpanRecord = {
        kind: "span",
        phase: "start",
        spanId,
        parentSpanId,
        timestamp: startedAtTimestamp,
        startedAt: startedAtTimestamp,
        elapsedInMilliseconds: 0,
        scope,
        name,
        status: "running",
        context,
        fields: startingFields,
      };

      emit(startRecord);
    } catch {
      startingFields = {};
    }

    let isFinished = false;

    function finishSpan(status: SpanStatus, fields: LogFields, error?: Error): void {
      if (isFinished) {
        return;
      }

      isFinished = true;

      try {
        const timestampInMilliseconds = readClock(clock);
        const endingFields = redactFields(fields, secrets);
        const combinedFields = { ...startingFields, ...endingFields };
        const spanFields =
          error === undefined
            ? combinedFields
            : { ...combinedFields, error: redactError(error, secrets) };

        const record: SpanRecord = {
          kind: "span",
          phase: "end",
          spanId,
          parentSpanId,
          timestamp: formatTimestamp(timestampInMilliseconds),
          startedAt: startedAtTimestamp,
          elapsedInMilliseconds: Math.max(0, Math.round(timestampInMilliseconds - startedAt)),
          scope,
          name,
          status,
          context,
          fields: spanFields,
        };

        emit(record);
      } catch {
        return;
      }
    }

    return {
      isEnabled: true,
      spanId,
      end: (fields) => finishSpan("ok", fields ?? {}),
      fail: (error, fields) => finishSpan("error", fields ?? {}, error),
      cancel: (fields) => finishSpan("cancelled", fields ?? {}),
      event: (event, fields) => writeLog(scope, context, "info", event, fields ?? {}),
      diagnostic: (event, fields) => writeDiagnostic(scope, context, event, fields ?? {}),
      span: (childName, fields) => createSpan(scope, context, childName, fields ?? {}, spanId),
    };
  }

  function createLogger(scope: string, context: LogContext): Logger {
    return {
      isEnabled: true,
      isTextEnabled,
      scope,
      context,
      log: (level, event, fields) => writeLog(scope, context, level, event, fields ?? {}),
      debug: (event, fields) => writeLog(scope, context, "debug", event, fields ?? {}),
      info: (event, fields) => writeLog(scope, context, "info", event, fields ?? {}),
      warn: (event, fields) => writeLog(scope, context, "warn", event, fields ?? {}),
      error: (event, fields) => writeLog(scope, context, "error", event, fields ?? {}),
      diagnostic: (event, fields) => writeDiagnostic(scope, context, event, fields ?? {}),
      span: (name, fields, parentSpanId) =>
        createSpan(scope, context, name, fields ?? {}, parentSpanId ?? null),
      child: (patch) => createLogger(scope, mergeContext(context, patch)),
      withScope: (nextScope) => createLogger(nextScope, context),
    };
  }

  return {
    isEnabled,
    isTextEnabled,
    logger(scope) {
      if (!isEnabled) {
        return createDisabledLogger(scope, options.context ?? EMPTY_LOG_CONTEXT);
      }

      return createLogger(scope, options.context ?? EMPTY_LOG_CONTEXT);
    },
    addSecret,
  };
}
