import { describe, expect, test } from "bun:test";

import { selectKeyMessages } from "@/key/messages";

describe("selectKeyMessages", () => {
  test("uses Spanish for Spanish browsers", () => {
    expect(selectKeyMessages("es-AR").title).toBe("Tu clave de Gemini");
  });

  test("defaults to Spanish for unknown languages", () => {
    expect(selectKeyMessages("").title).toBe("Tu clave de Gemini");
  });

  test("uses English for English browsers", () => {
    expect(selectKeyMessages("en-US").title).toBe("Your Gemini key");
  });
});
