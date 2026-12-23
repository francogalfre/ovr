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
  test("finds a ready model only when the name is exactly that thing", () => {
    expect(findObjectModel("tomato")).toBe("food/tomato");
    expect(findObjectModel(" A Frying Pan ")).toBe("food/pan");
  });

  test("returns null for anything more specific or unknown", () => {
    expect(findObjectModel("coffee machine")).toBeNull();
    expect(findObjectModel("hammer with a yellow handle")).toBeNull();
    expect(findObjectModel("__proto__")).toBeNull();
  });

  test("offers between 30 and 50 models", () => {
    expect(new Set(Object.values(OBJECT_MODELS)).size).toBeGreaterThanOrEqual(30);
    expect(new Set(Object.values(OBJECT_MODELS)).size).toBeLessThanOrEqual(50);
  });
});

describe("fromCamera", () => {
  test("is off unless the model sets it", () => {
    const parsed = ObjectArgumentsSchema.parse({
      objects: ["a mug", { name: "a cup", fromCamera: true }, { name: "a jar", fromCamera: "yes" }],
    });

    expect(parsed.objects.map((object) => object.fromCamera)).toEqual([false, true, false]);
  });
});
