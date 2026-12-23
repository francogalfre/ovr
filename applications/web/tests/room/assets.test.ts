import { createRequire } from "node:module";

import { describe, expect, test } from "bun:test";

import { ENGINE_DIRECTORY, ENGINE_PACKAGE_NAME, ENGINE_VERSION } from "@/room/assets";

describe("room engine assets", () => {
  test("keeps the engine version equal to the installed package", async () => {
    const require = createRequire(import.meta.url);
    const manifestPath = require.resolve(`${ENGINE_PACKAGE_NAME}/package.json`);
    const manifest = await Bun.file(manifestPath).json();

    expect(manifest.version).toBeString();
    expect(ENGINE_VERSION).toBe(manifest.version);
    expect(ENGINE_DIRECTORY).toBe(`room/${manifest.version}`);
  });
});
