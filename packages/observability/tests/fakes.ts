import type { LogSink, ObservabilityRecord } from "@ovr/observability/schema";

export type RecordingSink = {
  sink: LogSink;
  records: ObservabilityRecord[];
};

export function createRecordingSink(): RecordingSink {
  const records: ObservabilityRecord[] = [];

  return {
    sink: {
      write(record) {
        records.push(record);
      },
    },
    records,
  };
}
