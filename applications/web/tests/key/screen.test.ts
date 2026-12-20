import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { KeyScreen } from "@/key/screen";
import { createKeyStore } from "@/key/store";

const store = createKeyStore();
const noop = () => undefined;

describe("KeyScreen", () => {
  test("shows the Spanish setup form with a provider selector, password field and Gemini key link", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store,
        language: "es-AR",
        provider: "gemini",
        onProviderChange: noop,
      }),
    );
    expect(markup).toContain('type="password"');
    expect(markup).toContain('href="https://aistudio.google.com/apikey"');
    expect(markup).toContain('value="gemini"');
    expect(markup).toContain('value="openai"');
    expect(markup).toContain("Recordar en este dispositivo");
    expect(markup).toContain("mejorar sus productos");
  });

  test("shows the OpenAI key setup when OpenAI is selected", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store,
        language: "en-US",
        provider: "openai",
        onProviderChange: noop,
      }),
    );
    expect(markup).toContain("Your OpenAI key");
    expect(markup).toContain("https://platform.openai.com/api-keys");
    expect(markup).toContain("Remember on this device");
  });
});
