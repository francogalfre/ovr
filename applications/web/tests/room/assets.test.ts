import { createRequire } from "node:module";

import { describe, expect, test } from "bun:test";

import {
  ENGINE_DIRECTORY,
  ENGINE_FILES,
  ENGINE_LICENSE_PATH,
  ENGINE_NOTICE_PATH,
  ENGINE_PACKAGE_NAME,
  ENGINE_VERSION,
} from "@/room/assets";

describe("room engine assets", () => {
  test("keeps the engine version equal to the installed package", async () => {
    const require = createRequire(import.meta.url);
    const manifestPath = require.resolve(`${ENGINE_PACKAGE_NAME}/package.json`);
    const manifest = await Bun.file(manifestPath).json();

    expect(manifest.version).toBeString();
    expect(ENGINE_VERSION).toBe(manifest.version);
    expect(ENGINE_DIRECTORY).toBe(`room/${manifest.version}`);
  });

  test("ships the license and notice as text files", () => {
    expect(ENGINE_FILES.get("LICENSE.txt")).toBe("LICENSE");
    expect(ENGINE_FILES.get("NOTICE.txt")).toBe("dist/LICENSE");
    expect(ENGINE_LICENSE_PATH).toBe("/room/1.0.0/LICENSE.txt");
    expect(ENGINE_NOTICE_PATH).toBe("/room/1.0.0/NOTICE.txt");
  });
});
