import { describe, expect, test } from "bun:test";

import { ApiKeySchema } from "@/key/schema";

describe("ApiKeySchema", () => {
  test("accepts a key and trims surrounding whitespace", () => {
    const parsedKey = ApiKeySchema.safeParse("  AIzaSyExampleKey  ");

    expect(parsedKey.success).toBe(true);
    expect(parsedKey.success ? parsedKey.data : null).toBe("AIzaSyExampleKey");
  });

  test("rejects an empty or blank key", () => {
    expect(ApiKeySchema.safeParse("").success).toBe(false);
    expect(ApiKeySchema.safeParse("   ").success).toBe(false);
  });

  test("rejects a key with spaces inside", () => {
    expect(ApiKeySchema.safeParse("AIza key").success).toBe(false);
    expect(ApiKeySchema.safeParse("AIza\tkey").success).toBe(false);
  });
});
