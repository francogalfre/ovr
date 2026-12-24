import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import { PictureLibrarySchema } from "@ovr/drawing/library/schema";

const LIBRARY_FILE = join(import.meta.dir, "../../public/pictures.json");

describe("shipped picture library", () => {
  test("ships a library the app can read", async () => {
    const { pictures } = PictureLibrarySchema.parse(await Bun.file(LIBRARY_FILE).json());

    expect(Object.keys(pictures).length).toBeGreaterThan(1000);
    expect(pictures["🍅"]?.lines.length).toBeGreaterThan(0);
    expect(pictures["🥬"]).toBeUndefined();
  });
});
