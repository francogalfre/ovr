import { describe, expect, test } from "bun:test";

import { z } from "zod";

const ManifestSchema = z.object({
  display: z.literal("standalone"),
  background_color: z.string(),
  theme_color: z.string(),
  icons: z.array(z.object({ sizes: z.string(), purpose: z.string() })),
});

function readPublicFile(path: string): Promise<string> {
  return Bun.file(new URL(path, import.meta.url)).text();
}

describe("installable shell", () => {
  test("declares 192, 512 and maskable icons on the Umbra background", async () => {
    const source = await readPublicFile("../../public/manifest.webmanifest");
    const manifest = ManifestSchema.parse(JSON.parse(source));
    const icons = manifest.icons.map((icon) => `${icon.sizes} ${icon.purpose}`);

    expect(icons).toEqual(["192x192 any", "512x512 any", "512x512 maskable"]);
    expect(manifest.background_color).toBe("#0B0B0F");
    expect(manifest.theme_color).toBe("#0B0B0F");
  });

  test("tells iOS which icon and status bar to use from the home screen", async () => {
    const page = await readPublicFile("../../index.html");

    expect(page).toContain('rel="apple-touch-icon"');
    expect(page).toContain("apple-mobile-web-app-status-bar-style");
    expect(page).toContain("viewport-fit=cover");
  });
});
