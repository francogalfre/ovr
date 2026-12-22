import { describe, expect, test } from "bun:test";

import { MAXIMUM_SAY_WORDS } from "@ovr/contracts/guide/limits";
import { GuideSchema } from "@ovr/contracts/guide/schema";

import {
  createValidError,
  createValidGuide,
  createValidPart,
  createValidStep,
  withoutField,
} from "@tests/guide/fixtures";

function withStep(step: Partial<ReturnType<typeof createValidStep>>) {
  return {
    ...createValidGuide(),
    steps: [{ ...createValidStep(), ...step }],
  };
}

function withError(error: Partial<ReturnType<typeof createValidError>>) {
  return {
    ...createValidGuide(),
    steps: [{ ...createValidStep(), errors: [{ ...createValidError(), ...error }] }],
  };
}

function withPart(part: Partial<ReturnType<typeof createValidPart>>) {
  return {
    ...createValidGuide(),
    parts: [{ ...createValidPart(), ...part }],
  };
}

function withRequiredStepFieldMissing(field: keyof ReturnType<typeof createValidStep>) {
  return {
    ...createValidGuide(),
    steps: [withoutField(createValidStep(), field)],
  };
}

function withRequiredErrorFieldMissing(field: keyof ReturnType<typeof createValidError>) {
  return {
    ...createValidGuide(),
    steps: [{ ...createValidStep(), errors: [withoutField(createValidError(), field)] }],
  };
}

function withRequiredPartFieldMissing(field: keyof ReturnType<typeof createValidPart>) {
  return {
    ...createValidGuide(),
    parts: [withoutField(createValidPart(), field)],
  };
}

describe("GuideSchema", () => {
  test("accepts a valid guide", () => {
    expect(GuideSchema.safeParse(createValidGuide()).success).toBe(true);
  });

  test("accepts a say line at the word limit", () => {
    const guide = withStep({ say: "palabra ".repeat(MAXIMUM_SAY_WORDS) });

    expect(GuideSchema.safeParse(guide).success).toBe(true);
  });

  test("rejects a say line over the word limit", () => {
    const guide = withStep({ say: "palabra ".repeat(MAXIMUM_SAY_WORDS + 1) });

    expect(GuideSchema.safeParse(guide).success).toBe(false);
  });

  test("rejects an error say line over the word limit", () => {
    const guide = withError({ say: "palabra ".repeat(MAXIMUM_SAY_WORDS + 1) });

    expect(GuideSchema.safeParse(guide).success).toBe(false);
  });

  test("rejects a guide with an empty say line", () => {
    const guide = withStep({ say: "" });

    expect(GuideSchema.safeParse(guide).success).toBe(false);
  });

  const requiredGuideFields = [
    "id",
    "version",
    "title",
    "language",
    "category",
    "parts",
    "steps",
  ] as const;

  for (const field of requiredGuideFields) {
    test(`rejects a guide missing ${field}`, () => {
      const guide = withoutField(createValidGuide(), field);

      expect(GuideSchema.safeParse(guide).success).toBe(false);
    });
  }

  const requiredPartFields = ["id", "label", "count"] as const;

  for (const field of requiredPartFields) {
    test(`rejects a part missing ${field}`, () => {
      const guide = withRequiredPartFieldMissing(field);

      expect(GuideSchema.safeParse(guide).success).toBe(false);
    });
  }

  const requiredStepFields = ["id", "say", "parts", "success", "errors"] as const;

  for (const field of requiredStepFields) {
    test(`rejects a step missing ${field}`, () => {
      const guide = withRequiredStepFieldMissing(field);

      expect(GuideSchema.safeParse(guide).success).toBe(false);
    });
  }

  const requiredErrorFields = ["id", "looksLike", "say"] as const;

  for (const field of requiredErrorFields) {
    test(`rejects an error missing ${field}`, () => {
      const guide = withRequiredErrorFieldMissing(field);

      expect(GuideSchema.safeParse(guide).success).toBe(false);
    });
  }

  const itemLists = [
    ["recipe", "ingredients"],
    ["find", "objects"],
  ] as const;

  for (const [category, list] of itemLists) {
    test(`rejects a ${category} guide without ${list}`, () => {
      const guide = { ...createValidGuide(), category };

      expect(GuideSchema.safeParse(guide).success).toBe(false);
    });
  }

  test("rejects a step that names an undeclared part", () => {
    const guide = withStep({ parts: ["rueda"] });

    expect(GuideSchema.safeParse(guide).success).toBe(false);
  });

  test("rejects a part with a zero count", () => {
    const guide = withPart({ count: 0 });

    expect(GuideSchema.safeParse(guide).success).toBe(false);
  });
});
