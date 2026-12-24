import { DIAGNOSTIC_MIME_TYPE } from "@ovr/copilot/debug/limits";
import type { DownloadEnvironment, TextClipboard } from "@ovr/copilot/debug/schema";

export function downloadTextFile(
  fileName: string,
  text: string,
  environment: DownloadEnvironment,
): boolean {
  let url: string | null = null;
  let isDownloaded = false;

  try {
    url = environment.createObjectUrl(new Blob([text], { type: DIAGNOSTIC_MIME_TYPE }));
    environment.clickLink(url, fileName);
    isDownloaded = true;
  } catch {
    isDownloaded = false;
  }

  if (url !== null) {
    try {
      environment.revokeObjectUrl(url);
    } catch {
      return isDownloaded;
    }
  }

  return isDownloaded;
}

export async function copyText(text: string, clipboard: TextClipboard | null): Promise<boolean> {
  if (clipboard === null) {
    return false;
  }

  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
