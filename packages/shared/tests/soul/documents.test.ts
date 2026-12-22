import { describe, expect, test } from "bun:test";

import { buildDirectInstruction } from "@ovr/shared/soul/instructions";

const SOURCE_DIRECTORY = new URL("../../src/", import.meta.url);
const EM_DASH = String.fromCharCode(0x2014);

async function readDocument(path: string): Promise<string> {
  return Bun.file(new URL(path, SOURCE_DIRECTORY)).text();
}

async function listDocuments(pattern: string): Promise<string[]> {
  const paths = await Array.fromAsync(new Bun.Glob(pattern).scan(SOURCE_DIRECTORY.pathname));

  return paths.toSorted();
}

describe("instruction documents", () => {
  test("every markdown file is non empty and has no em dash", async () => {
    const paths = await listDocuments("**/*.md");

    expect(paths.length).toBeGreaterThanOrEqual(7);

    for (const content of await Promise.all(paths.map(readDocument))) {
      expect(content.trim().length).toBeGreaterThan(0);
      expect(content).not.toContain(EM_DASH);
    }
  });

  test("every skill on disk is registered and reaches the direct instruction", async () => {
    const skillPaths = await listDocuments("skills/*.md");
    const skills = await Promise.all(skillPaths.map(readDocument));
    const registry = await readDocument("soul/documents.ts");
    const instruction = buildDirectInstruction({
      language: "en",
      documents: {
        soul: await readDocument("soul/SOUL.md"),
        backend: "",
        delegation: "",
        skills,
      },
    });

    for (const [index, path] of skillPaths.entries()) {
      expect(registry).toContain(`${path}?raw`);
      expect(instruction).toContain((skills[index] ?? "missing").trim());
    }
  });
});
