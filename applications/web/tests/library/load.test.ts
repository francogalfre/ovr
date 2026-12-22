import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { NOOP_LOGGER } from "@ovr/observability/logger";

import { createLibraryLoader } from "@/library/load";
import { PictureLibrarySchema } from "@/library/schema";

const LIBRARY_FILE = join(import.meta.dir, "../../public/pictures.json");

describe("createLibraryLoader", () => {
  test("loads the library once", async () => {
    let requestCount = 0;
    const loadLibrary = createLibraryLoader(async () => {
      requestCount += 1;

      return Response.json({ pictures: { "🔑": { lines: ["M1 1 L2 2"] } } });
    }, NOOP_LOGGER);

    await loadLibrary();
    const library = await loadLibrary();

    expect(library["🔑"]).toEqual({ lines: ["M1 1 L2 2"], fills: [] });
    expect(requestCount).toBe(1);
  });

  test("answers with an empty library after a failure and tries again later", async () => {
    let requestCount = 0;
    const loadLibrary = createLibraryLoader(async () => {
      requestCount += 1;

      return requestCount === 1
        ? new Response(null, { status: 404 })
        : Response.json({ pictures: { "🔑": { lines: [] } } });
    }, NOOP_LOGGER);

    expect(await loadLibrary()).toEqual({});
    expect(Object.keys(await loadLibrary())).toEqual(["🔑"]);
  });

  test("ships a library the app can read", async () => {
    const { pictures } = PictureLibrarySchema.parse(await Bun.file(LIBRARY_FILE).json());

    expect(Object.keys(pictures).length).toBeGreaterThan(1000);
    expect(pictures["🍅"]?.lines.length).toBeGreaterThan(0);
    expect(pictures["🥬"]).toBeUndefined();
  });
});
