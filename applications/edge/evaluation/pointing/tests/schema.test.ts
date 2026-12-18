import { readFileSync } from "node:fs";

import { describe, expect, test } from "bun:test";

import { PointingCaseSchema, PointingCasesSchema } from "@evaluation/pointing/schema";
import type { PointingCase } from "@evaluation/pointing/schema";

const VALID_CASE: PointingCase = {
  photo: "bolt.jpg",
  label: "the short cam lock",
  point: [250, 500],
  radius: 40,
  box: [100, 300, 400, 700],
};

describe("pointing case schema", () => {
  test("accepts a valid case", () => {
    expect(PointingCaseSchema.parse(VALID_CASE)).toEqual(VALID_CASE);
  });

  test("accepts an empty cases list", () => {
    expect(PointingCasesSchema.parse([])).toEqual([]);
  });

  test("rejects coordinates below 0 and above 1000", () => {
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, point: [-1, 500] }).success).toBe(false);
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, point: [250, 1001] }).success).toBe(false);
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, box: [-1, 300, 400, 700] }).success).toBe(
      false,
    );
  });

  test("rejects a box whose minimum is not below its maximum", () => {
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, box: [250, 300, 250, 700] }).success).toBe(
      false,
    );
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, box: [100, 500, 400, 500] }).success).toBe(
      false,
    );
  });

  test("rejects a point outside its box", () => {
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, point: [50, 500] }).success).toBe(false);
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, point: [250, 900] }).success).toBe(false);
  });

  test("rejects a radius that is not positive", () => {
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, radius: 0 }).success).toBe(false);
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, radius: -10 }).success).toBe(false);
  });

  test("rejects a photo that is not a one word JPEG file name", () => {
    for (const photo of ["bolt screw.jpg", "folder/bolt.jpg", "bolt.png", ""]) {
      expect(PointingCaseSchema.safeParse({ ...VALID_CASE, photo }).success).toBe(false);
    }
  });

  test("rejects an empty label", () => {
    expect(PointingCaseSchema.safeParse({ ...VALID_CASE, label: "   " }).success).toBe(false);
  });

  test("validates the committed cases file", () => {
    const casesUrl = new URL("../cases.json", import.meta.url);
    const parsedCases = PointingCasesSchema.parse(JSON.parse(readFileSync(casesUrl, "utf8")));

    expect(Array.isArray(parsedCases)).toBe(true);
  });
});
