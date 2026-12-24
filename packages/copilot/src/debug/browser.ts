import type { DownloadEnvironment, TextClipboard } from "@ovr/copilot/debug/schema";

export const browserDownloadEnvironment: DownloadEnvironment = {
  createObjectUrl(blob) {
    return URL.createObjectURL(blob);
  },
  revokeObjectUrl(url) {
    URL.revokeObjectURL(url);
  },
  clickLink(url, fileName) {
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.rel = "noopener";
    document.body.append(link);
    link.click();
    link.remove();
  },
};

export function readBrowserClipboard(): TextClipboard | null {
  try {
    return globalThis.navigator?.clipboard ?? null;
  } catch {
    return null;
  }
}
