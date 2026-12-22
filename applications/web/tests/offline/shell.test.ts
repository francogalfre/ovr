import { describe, expect, test } from "bun:test";

import {
  buildShellAssetList,
  createCacheName,
  findOutdatedCacheNames,
  selectOfflineStrategy,
} from "@/offline/shell";

const ORIGIN = "https://ovr.test";
const SHELL_ASSETS = ["/index.html", "/assets/index-abc.js", "/icons/large.png"];

describe("selectOfflineStrategy", () => {
  test("handles same-origin GET requests for shell assets", () => {
    const strategy = selectOfflineStrategy(
      { url: `${ORIGIN}/assets/index-abc.js`, method: "GET", mode: "cors" },
      ORIGIN,
      SHELL_ASSETS,
    );

    expect(strategy).toBe("shell");
  });

  test("handles same-origin navigations with the cached HTML fallback", () => {
    const strategy = selectOfflineStrategy(
      { url: `${ORIGIN}/session`, method: "GET", mode: "navigate" },
      ORIGIN,
      SHELL_ASSETS,
    );

    expect(strategy).toBe("navigation");
  });

  test("ignores provider requests from other origins", () => {
    const openaiRequest = selectOfflineStrategy(
      { url: "https://api.openai.com/v1/live/sessions", method: "GET", mode: "cors" },
      ORIGIN,
      SHELL_ASSETS,
    );
    const geminiRequest = selectOfflineStrategy(
      {
        url: "https://generativelanguage.googleapis.com/v1beta/models",
        method: "GET",
        mode: "cors",
      },
      ORIGIN,
      SHELL_ASSETS,
    );

    expect(openaiRequest).toBeNull();
    expect(geminiRequest).toBeNull();
  });

  test("ignores requests that are not in the shell list", () => {
    const apiRequest = selectOfflineStrategy(
      { url: `${ORIGIN}/api/health`, method: "GET", mode: "cors" },
      ORIGIN,
      SHELL_ASSETS,
    );
    const unknownAsset = selectOfflineStrategy(
      { url: `${ORIGIN}/assets/other-123.js`, method: "GET", mode: "cors" },
      ORIGIN,
      SHELL_ASSETS,
    );

    expect(apiRequest).toBeNull();
    expect(unknownAsset).toBeNull();
  });

  test("ignores methods other than GET", () => {
    const strategy = selectOfflineStrategy(
      { url: `${ORIGIN}/index.html`, method: "POST", mode: "cors" },
      ORIGIN,
      SHELL_ASSETS,
    );

    expect(strategy).toBeNull();
  });
});

describe("shell cache", () => {
  test("creates a cache name from the build version", () => {
    expect(createCacheName("abc123")).toBe("ovr-shell-abc123");
  });

  test("lists old shell caches and leaves the current one and other caches alone", () => {
    const outdated = findOutdatedCacheNames(
      ["ovr-shell-old", "ovr-shell-current", "other-cache"],
      "ovr-shell-current",
    );

    expect(outdated).toEqual(["ovr-shell-old"]);
  });

  test("builds the shell asset list from the real build files", () => {
    const assets = buildShellAssetList([
      "assets/index-abc.js",
      "index.html",
      "sw.js",
      "_headers",
      "assets/index-abc.js.map",
      "manifest.webmanifest",
      "icons/maskable.png",
      "icons/large.png",
      "icons/small.png",
      "icons/touch.png",
      "icon.svg",
      "assets/geist-abc.woff2",
      "assets/index-def.css",
    ]);

    expect(assets).toEqual([
      "/assets/geist-abc.woff2",
      "/assets/index-abc.js",
      "/assets/index-def.css",
      "/icon.svg",
      "/icons/large.png",
      "/icons/maskable.png",
      "/icons/small.png",
      "/icons/touch.png",
      "/index.html",
      "/manifest.webmanifest",
    ]);
  });
});
