import { describe, expect, test } from "bun:test";

import { z } from "zod";

const ManifestSchema = z.object({
  id: z.string(),
  lang: z.string(),
  dir: z.string(),
  display: z.literal("standalone"),
  orientation: z.string(),
  categories: z.array(z.string()),
  background_color: z.string(),
  theme_color: z.string(),
  icons: z.array(
    z.object({
      src: z.string(),
      sizes: z.string(),
      type: z.string(),
      purpose: z.string(),
    }),
  ),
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
    expect(manifest.icons.every((icon) => icon.type === "image/webp")).toBe(true);
    expect(manifest.background_color).toBe("#0B0B0F");
    expect(manifest.theme_color).toBe("#0B0B0F");
  });

  test("identifies the app, language, direction and categories", async () => {
    const source = await readPublicFile("../../public/manifest.webmanifest");
    const manifest = ManifestSchema.parse(JSON.parse(source));

    expect(manifest.id).toBe("/");
    expect(manifest.lang).toBe("en");
    expect(manifest.dir).toBe("ltr");
    expect(manifest.orientation).toBe("any");
    expect(manifest.categories).toEqual(["productivity", "utilities"]);
    expect(JSON.parse(source)).not.toHaveProperty("shortcuts");
  });

  test("gives iOS its icon and status bar and declares web app metadata", async () => {
    const page = await readPublicFile("../../index.html");

    expect(page).toContain('rel="apple-touch-icon"');
    expect(page).toContain("apple-mobile-web-app-status-bar-style");
    expect(page).toContain("apple-mobile-web-app-title");
    expect(page).toContain("mobile-web-app-capable");
    expect(page).toContain('name="color-scheme" content="dark"');
    expect(page).toContain('name="format-detection" content="telephone=no"');
    expect(page).toContain("viewport-fit=cover");
    expect(page).toContain("<noscript>");
  });

  test("publishes canonical link, Open Graph and Twitter metadata", async () => {
    const page = (await readPublicFile("../../index.html")).replaceAll(/\s+/gu, " ");
    const site = "https://ovr.francogalfre-code.workers.dev/";

    expect(page).toContain("<title>Ovr: the copilot that draws what to do</title>");
    expect(page).toContain(`rel="canonical" href="${site}"`);
    expect(page).toContain('property="og:type" content="website"');
    expect(page).toContain('property="og:title" content="Ovr: the copilot that draws what to do"');
    expect(page).toContain(`property="og:url" content="${site}"`);
    expect(page).toContain(`property="og:image" content="${site}card.jpg"`);
    expect(page).toContain('property="og:image:width" content="1200"');
    expect(page).toContain('property="og:image:height" content="630"');
    expect(page).toContain('property="og:image:alt"');
    expect(page).toContain('property="og:locale" content="en_US"');
    expect(page).toContain('property="og:locale:alternate" content="es_AR"');
    expect(page).toContain('name="twitter:card" content="summary_large_image"');
    expect(page).toContain(`name="twitter:image" content="${site}card.jpg"`);
    expect(page).not.toContain("application/ld+json");
  });

  test("ships robots and a security contact without personal data", async () => {
    const robots = await readPublicFile("../../public/robots.txt");
    const security = await readPublicFile("../../public/.well-known/security.txt");

    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(security).toContain(
      "Contact: https://github.com/francogalfre/ovr/security/advisories/new",
    );
    expect(security).not.toContain("@");
    expect(security).toContain("Expires: 2027-12-22T00:00:00.000Z");
  });

  test("keeps the logo and social card under their size budgets", async () => {
    const logo = Bun.file(new URL("../../public/logo.webp", import.meta.url));
    const card = Bun.file(new URL("../../public/card.jpg", import.meta.url));

    expect(logo.size).toBeLessThan(60_000);
    expect(card.size).toBeLessThan(200_000);
    expect(logo.type).toBe("image/webp");
    expect(card.type).toBe("image/jpeg");
  });
});
