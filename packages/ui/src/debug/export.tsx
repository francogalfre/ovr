import { useState } from "react";
import type { ReactElement } from "react";

import { browserDownloadEnvironment, readBrowserClipboard } from "@ovr/copilot/debug/browser";
import { DIAGNOSTIC_EXPORT_FILE_NAME } from "@ovr/copilot/debug/limits";
import { selectDebugMessages } from "@ovr/ui/debug/messages";
import type { DebugLogs } from "@ovr/copilot/debug/schema";
import { copyText, downloadTextFile } from "@ovr/copilot/debug/share";

export type DebugExportProps = {
  logs: DebugLogs;
  language: string;
};

const BUTTON_CLASS_NAME =
  "inline-flex min-h-11 items-center text-sm text-gris underline underline-offset-4 hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

export function DebugExport({ logs, language }: DebugExportProps): ReactElement | null {
  const [status, setStatus] = useState("");

  if (!logs.isEnabled) {
    return null;
  }

  const messages = selectDebugMessages(language);

  function handleDownload(): void {
    const isDownloaded = downloadTextFile(
      DIAGNOSTIC_EXPORT_FILE_NAME,
      logs.exportText(),
      browserDownloadEnvironment,
    );
    setStatus(isDownloaded ? messages.exported : messages.failed);
  }

  function handleCopy(): void {
    void copyText(logs.exportText(), readBrowserClipboard()).then((isCopied) => {
      setStatus(isCopied ? messages.copied : messages.failed);
    });
  }

  return (
    <div className="pointer-events-auto flex items-center gap-4">
      <button type="button" onClick={handleDownload} className={BUTTON_CLASS_NAME}>
        {messages.exportLabel}
      </button>
      <button type="button" onClick={handleCopy} className={BUTTON_CLASS_NAME}>
        {messages.copyLabel}
      </button>
      {status !== "" && (
        <span aria-live="polite" className="text-sm text-gris">
          {status}
        </span>
      )}
    </div>
  );
}
