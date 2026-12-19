export const OBSERVABILITY_FORMAT_VERSION = 1;

export type LogLevel = "debug" | "info" | "warn" | "error";
export type SpanStatus = "running" | "ok" | "error" | "cancelled";
export type SpanPhase = "start" | "end";

export type LogContext = {
  traceId: string | null;
  sessionId: string | null;
  callId: string | null;
};

export type LogContextPatch = {
  traceId?: string;
  sessionId?: string;
  callId?: string;
};

export const EMPTY_LOG_CONTEXT: LogContext = {
  traceId: null,
  sessionId: null,
  callId: null,
};

export type LogValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Error
  | readonly LogValue[]
  | LogObject;

export type LogObject = { readonly [key: string]: LogValue };

export type LogFields = LogObject;

export type LogRecord = {
  kind: "log";
  timestamp: string;
  elapsedInMilliseconds: number;
  level: LogLevel;
  scope: string;
  event: string;
  context: LogContext;
  fields: LogFields;
};

export type SpanRecord = {
  kind: "span";
  phase: SpanPhase;
  spanId: string;
  parentSpanId: string | null;
  timestamp: string;
  startedAt: string;
  elapsedInMilliseconds: number;
  scope: string;
  name: string;
  status: SpanStatus;
  context: LogContext;
  fields: LogFields;
};

export type ObservabilityRecord = LogRecord | SpanRecord;

export type LogSink = {
  write: (record: ObservabilityRecord) => void;
};

export type DiagnosticExport = {
  version: number;
  exportedAt: string;
  records: ObservabilityRecord[];
};

export type Logger = {
  readonly isEnabled: boolean;
  readonly isTextEnabled: boolean;
  readonly scope: string;
  readonly context: LogContext;
  log: (level: LogLevel, event: string, fields?: LogFields) => void;
  debug: (event: string, fields?: LogFields) => void;
  info: (event: string, fields?: LogFields) => void;
  warn: (event: string, fields?: LogFields) => void;
  error: (event: string, fields?: LogFields) => void;
  diagnostic: (event: string, fields?: LogFields) => void;
  span: (name: string, fields?: LogFields, parentSpanId?: string | null) => Span;
  child: (context: LogContextPatch) => Logger;
  withScope: (scope: string) => Logger;
};

export type Span = {
  readonly isEnabled: boolean;
  readonly spanId: string | null;
  end: (fields?: LogFields) => void;
  fail: (error: Error, fields?: LogFields) => void;
  cancel: (fields?: LogFields) => void;
  event: (name: string, fields?: LogFields) => void;
  diagnostic: (name: string, fields?: LogFields) => void;
  span: (name: string, fields?: LogFields) => Span;
};

export type ObservabilityOptions = {
  sinks: readonly LogSink[];
  clock?: () => number;
  isEnabled?: boolean;
  isTextEnabled?: boolean;
  context?: LogContext;
  secrets?: readonly string[];
};

export type Observability = {
  readonly isEnabled: boolean;
  readonly isTextEnabled: boolean;
  logger: (scope: string) => Logger;
  addSecret: (secret: string) => void;
};
