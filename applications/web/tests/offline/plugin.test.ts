import { describe, expect, test } from "bun:test";

import { fillWorkerSource, selectShellFiles } from "@/offline/plugin";

describe("selectShellFiles", () => {
  test("keeps the files the app needs to open and leaves the rest out", () => {
    const shellFiles = selectShellFiles([
      "index.html",
      "sw.js",
      "_headers",
      "assets/index-abc.js.map",
      "assets/worker-abc.js",
      "manifest.webmanifest",
      "icon.svg",
      "logo.webp",
    ]);

    expect(shellFiles).toEqual([
      "assets/worker-abc.js",
      "icon.svg",
      "index.html",
      "logo.webp",
      "manifest.webmanifest",
    ]);
  });
});

describe("fillWorkerSource", () => {
  test("lists the page by the address that does not redirect", () => {
    const source = 'const version="__OVR_SHELL_VERSION__",assets=[`__OVR_SHELL_ASSETS__`];';

    expect(fillWorkerSource(source, ["assets/a.js", "index.html"], "abc")).toBe(
      'const version="abc",assets=["/assets/a.js","/"];',
    );
  });

  test("rejects a worker without a place for the assets", () => {
    expect(() => fillWorkerSource("const assets=[];", ["index.html"], "abc")).toThrow(
      "no place for the shell assets",
    );
  });
});

describe("on demand files", () => {
  test("leaves the 3D chunk and the models out of the shell", () => {
    const files = [
      "assets/main-1.js",
      "assets/solids-1.js",
      "assets/segmenter-1.js",
      "models/food/colormap.png",
      "room/1.0.0/xr.js",
      "room/1.0.0/xr-slam.js",
    ];

    expect(selectShellFiles(files)).toEqual(["assets/main-1.js"]);
  });

  test("leaves the cut model runtime to the first outline", () => {
    const files = [
      "assets/main-1.js",
      "assets/segmenter-2.js",
      "assets/vision_wasm_module_internal-3.js",
    ];

    expect(selectShellFiles(files)).toEqual(["assets/main-1.js"]);
  });
});
