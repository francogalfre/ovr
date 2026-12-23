import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

import type { Plugin } from "vite";

import { ENGINE_DIRECTORY, ENGINE_FILES, ENGINE_PACKAGE_NAME } from "@ovr/web/room/assets";

const SCRIPT_EXTENSION = ".js";

const SCRIPT_TYPE = "text/javascript";

const TEXT_TYPE = "text/plain; charset=utf-8";

export function createRoomPlugin(): Plugin {
  return {
    name: "ovr-room",
    async generateBundle() {
      const files = await Promise.all(
        [...ENGINE_FILES].map(async ([name, source]) => ({
          type: "asset" as const,
          fileName: `${ENGINE_DIRECTORY}/${name}`,
          source: await readEngineFile(source),
        })),
      );

      files.forEach((file) => this.emitFile(file));
    },
    configureServer(server) {
      for (const [name, source] of ENGINE_FILES) {
        server.middlewares.use(`/${ENGINE_DIRECTORY}/${name}`, (_request, response, next) => {
          response.setHeader("content-type", selectContentType(name));
          readEngineFile(source).then((contents) => response.end(contents), next);
        });
      }
    },
  };
}

function selectContentType(name: string): string {
  return name.endsWith(SCRIPT_EXTENSION) ? SCRIPT_TYPE : TEXT_TYPE;
}

function readEngineFile(source: string): Promise<Buffer> {
  const require = createRequire(import.meta.url);
  const manifest = require.resolve(`${ENGINE_PACKAGE_NAME}/package.json`);

  return readFile(join(dirname(manifest), source));
}
