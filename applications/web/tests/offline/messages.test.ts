import { describe, expect, test } from "bun:test";

import { selectOfflineMessage } from "@/offline/messages";

describe("selectOfflineMessage", () => {
  test("names the selected provider in Rioplatense Spanish", () => {
    expect(selectOfflineMessage("es-AR", "gemini")).toBe(
      "Sin conexión. Ovr necesita internet para hablar con Gemini.",
    );
    expect(selectOfflineMessage("es-AR", "openai")).toBe(
      "Sin conexión. Ovr necesita internet para hablar con OpenAI.",
    );
  });

  test("defaults to Spanish for unknown languages", () => {
    expect(selectOfflineMessage("", "gemini")).toBe(
      "Sin conexión. Ovr necesita internet para hablar con Gemini.",
    );
  });

  test("uses English for English browsers", () => {
    expect(selectOfflineMessage("en-US", "openai")).toBe(
      "No connection. Ovr needs internet to talk to OpenAI.",
    );
  });
});
