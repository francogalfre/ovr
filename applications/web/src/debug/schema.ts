import type { Logger, ObservabilityRecord } from "@ovr/observability/schema";

export type DebugLogs = {
  readonly isEnabled: boolean;
  readonly logger: (scope: string) => Logger;
  readonly addSecret: (secret: string) => void;
  readonly getRecords: () => readonly ObservabilityRecord[];
  readonly clear: () => void;
  readonly exportText: () => string;
};

export type TextClipboard = {
  writeText: (text: string) => Promise<void>;
};

export type DownloadEnvironment = {
  createObjectUrl: (blob: Blob) => string;
  revokeObjectUrl: (url: string) => void;
  clickLink: (url: string, fileName: string) => void;
};

export type DebugMessages = {
  exportLabel: string;
  copyLabel: string;
  exported: string;
  copied: string;
  failed: string;
};
