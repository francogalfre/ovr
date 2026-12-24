import { describe, expect, test } from "bun:test";

import { selectCatch, selectKeyMessages, selectPlaceholder } from "@ovr/ui/key/messages";

describe("selectKeyMessages", () => {
  test("uses Rioplatense Spanish for Spanish browsers", () => {
    const messages = selectKeyMessages("es-AR");

    expect(messages.tagline).toBe("Apuntá la cámara y preguntá. Ovr te dibuja qué hacer.");
    expect(messages.startLabel).toBe("Empezar");
    expect(selectPlaceholder(messages, "gemini")).toBe("Pegá tu clave de Gemini");
    expect(selectCatch(messages, "gemini")).toBe("Gratis: Google puede usar lo que enviás. +18.");
    expect(messages.moreLabel).toBe("Más");
  });

  test("defaults to Spanish for unknown languages", () => {
    expect(selectKeyMessages("").startLabel).toBe("Empezar");
  });

  test("uses English for English browsers", () => {
    const messages = selectKeyMessages("en-US");

    expect(messages.tagline).toBe("Point your camera and ask. Ovr draws what to do.");
    expect(messages.startLabel).toBe("Start");
    expect(selectPlaceholder(messages, "openai")).toBe("Paste your OpenAI key");
    expect(selectCatch(messages, "openai")).toBe("OpenAI charges you per minute.");
    expect(messages.moreLabel).toBe("More");
  });

  test("keeps every data and cost fact in both languages", () => {
    const spanish = selectKeyMessages("es");
    const english = selectKeyMessages("en");

    expect(spanish.geminiPrivacyNote).toContain("puede revisarlos una persona");
    expect(spanish.geminiPrivacyNote).toContain("mayor de 18");
    expect(spanish.openaiPrivacyNote).toContain("30 días o más");
    expect(spanish.openaiPrivacyNote).toContain("se cobra por minuto");
    expect(spanish.geminiCostNote).toContain("cupo diario");
    expect(english.geminiPrivacyNote).toContain("a person may review them");
    expect(english.openaiPrivacyNote).toContain("30 days or more");
    expect(english.spendingNote).toContain("spending limit");
  });
});
