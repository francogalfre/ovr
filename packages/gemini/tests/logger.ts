import { createRecordBuffer } from "@ovr/observability/buffer";
import { createObservability } from "@ovr/observability/logger";
import type { Logger, ObservabilityRecord } from "@ovr/observability/schema";

export type CapturedLogger = {
  logger: Logger;
  findEvent: (event: string) => ObservabilityRecord | undefined;
};

export function createCapturedLogger(): CapturedLogger {
  const buffer = createRecordBuffer(100);
  const logger = createObservability({ sinks: [buffer] }).logger("gemini");

  return {
    logger,
    findEvent: (event) =>
      buffer.getRecords().find((record) => record.kind === "log" && record.event === event),
  };
}
