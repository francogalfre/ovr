import { describe, expect, test } from "bun:test";

import { findObjectModel, OBJECT_MODELS } from "@ovr/contracts/object/models";
import { MAXIMUM_OBJECT_COUNT, ObjectArgumentsSchema } from "@ovr/contracts/object/schema";

describe("ObjectArgumentsSchema", () => {
  test("keeps six objects and reports the rest", () => {
    const names = Array.from({ length: MAXIMUM_OBJECT_COUNT + 2 }, (_, index) => `object ${index}`);

    const parsed = ObjectArgumentsSchema.parse({ objects: names });

    expect(parsed.objects).toHaveLength(MAXIMUM_OBJECT_COUNT);
    expect(parsed.skippedNames).toEqual(["object 6", "object 7"]);
  });

  test("rejects a call with no usable object", () => {
    expect(ObjectArgumentsSchema.safeParse({ objects: [{ emoji: "🍅" }] }).success).toBe(false);
  });
});

describe("findObjectModel", () => {
  test("finds a ready model by emoji, with or without emoji style", () => {
    expect(findObjectModel("🍅")).toBe("food/tomato");
    expect(findObjectModel("🍽️")).toBe("food/plate");
  });

  test("returns null when there is none", () => {
    expect(findObjectModel("🚲")).toBeNull();
    expect(findObjectModel("__proto__")).toBeNull();
    expect(findObjectModel(undefined)).toBeNull();
  });

  test("offers between 30 and 50 models", () => {
    expect(Object.keys(OBJECT_MODELS).length).toBeGreaterThanOrEqual(30);
    expect(Object.keys(OBJECT_MODELS).length).toBeLessThanOrEqual(50);
  });
});
