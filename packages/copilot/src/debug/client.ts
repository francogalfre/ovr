import { createRecordBuffer } from "@ovr/observability/buffer";
import { createConsoleSink } from "@ovr/observability/console";
import { exportRecordsAsJsonLines } from "@ovr/observability/export";
import { createObservability } from "@ovr/observability/logger";
import { EMPTY_LOG_CONTEXT } from "@ovr/observability/schema";
import { createDebugIdentifier } from "@ovr/copilot/debug/identifier";
import { DIAGNOSTIC_BUFFER_CAPACITY } from "@ovr/copilot/debug/limits";
import { isDebugRequested } from "@ovr/copilot/debug/query";
import type { DebugLogs } from "@ovr/copilot/debug/schema";

const browserConsole = globalThis.console;

function writeLine(line: string): void {
  browserConsole.info(line);
}

function readSearch(): string {
  return globalThis.location?.search ?? "";
}

function createDebugLogs(): DebugLogs {
  const isEnabled = isDebugRequested(readSearch());
  const buffer = createRecordBuffer(DIAGNOSTIC_BUFFER_CAPACITY);
  const observability = createObservability({
    isEnabled,
    isTextEnabled: isEnabled,
    sinks: isEnabled ? [buffer, createConsoleSink({ writeLine })] : [],
    context: { ...EMPTY_LOG_CONTEXT, traceId: createDebugIdentifier() },
  });

  return {
    isEnabled: observability.isEnabled,
    logger: observability.logger,
    addSecret: observability.addSecret,
    getRecords: buffer.getRecords,
    clear: buffer.clear,
    exportText() {
      try {
        return exportRecordsAsJsonLines(buffer.getRecords());
      } catch {
        return "";
      }
    },
  };
}

export const debugLogs = createDebugLogs();
