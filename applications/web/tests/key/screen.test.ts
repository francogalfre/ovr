import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { KeyScreen } from "@/key/screen";
import { createKeyStore } from "@/key/store";

describe("KeyScreen", () => {
  const store = createKeyStore();

  test("shows the Spanish setup form with a password field and key link", () => {
    const markup = renderToStaticMarkup(createElement(KeyScreen, { store, language: "es-AR" }));

    expect(markup).toContain('type="password"');
    expect(markup).toContain('href="https://aistudio.google.com/apikey"');
    expect(markup).toContain("Recordar en este dispositivo");
    expect(markup).toContain("mejorar sus productos");
    expect(markup).toContain("límite de gasto");
  });

  test("shows the setup form in English for English browsers", () => {
    const markup = renderToStaticMarkup(createElement(KeyScreen, { store, language: "en-US" }));

    expect(markup).toContain("Your Gemini key");
    expect(markup).toContain("Remember on this device");
  });
});
