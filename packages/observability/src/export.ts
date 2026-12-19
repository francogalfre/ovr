import type { DiagnosticExport, ObservabilityRecord } from "@ovr/observability/schema";
import { OBSERVABILITY_FORMAT_VERSION } from "@ovr/observability/schema";

export function exportRecordsAsJson(
  records: readonly ObservabilityRecord[],
  exportedAt: string = new Date().toISOString(),
): string {
  const document: DiagnosticExport = {
    version: OBSERVABILITY_FORMAT_VERSION,
    exportedAt,
    records: [...records],
  };

  return JSON.stringify(document, null, 2);
}

export function exportRecordsAsJsonLines(records: readonly ObservabilityRecord[]): string {
  if (records.length === 0) {
    return "";
  }

  return `${records.map((record) => JSON.stringify(record)).join("\n")}\n`;
}
