import { describe, expect, test } from "bun:test";

import { copyText, downloadTextFile } from "@ovr/copilot/debug/share";
import type { DownloadEnvironment, TextClipboard } from "@ovr/copilot/debug/schema";

describe("diagnostic sharing", () => {
  test("downloads text through an injected environment", async () => {
    const createdUrls: string[] = [];
    const revokedUrls: string[] = [];
    const clickedLinks: Array<{ url: string; fileName: string }> = [];
    const blobs: Blob[] = [];
    const environment: DownloadEnvironment = {
      createObjectUrl(blob) {
        blobs.push(blob);
        createdUrls.push("blob:one");
        return "blob:one";
      },
      revokeObjectUrl(url) {
        revokedUrls.push(url);
      },
      clickLink(url, fileName) {
        clickedLinks.push({ url, fileName });
      },
    };

    const succeeded = downloadTextFile("ovr-diagnostics.jsonl", '{"event":"one"}\n', environment);

    expect(succeeded).toBe(true);
    expect(createdUrls).toEqual(["blob:one"]);
    expect(clickedLinks).toEqual([{ url: "blob:one", fileName: "ovr-diagnostics.jsonl" }]);
    expect(revokedUrls).toEqual(["blob:one"]);
    expect(blobs[0]?.type).toBe("application/jsonl");
    expect(await blobs[0]?.text()).toBe('{"event":"one"}\n');
  });

  test("returns false and never throws when downloading fails", () => {
    const environment: DownloadEnvironment = {
      createObjectUrl() {
        throw new Error("blob failed");
      },
      revokeObjectUrl() {},
      clickLink() {},
    };

    expect(downloadTextFile("logs.jsonl", "text", environment)).toBe(false);
  });

  test("copies text through the clipboard", async () => {
    const copied: string[] = [];
    const clipboard: TextClipboard = {
      async writeText(text) {
        copied.push(text);
      },
    };

    expect(await copyText("diagnostics", clipboard)).toBe(true);
    expect(copied).toEqual(["diagnostics"]);
  });

  test("returns false when the clipboard is missing or rejects", async () => {
    const rejectingClipboard: TextClipboard = {
      writeText() {
        return Promise.reject(new Error("denied"));
      },
    };

    expect(await copyText("diagnostics", null)).toBe(false);
    expect(await copyText("diagnostics", rejectingClipboard)).toBe(false);
  });
});
