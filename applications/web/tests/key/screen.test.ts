import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { KeyScreen } from "@/key/screen";
import { createKeyStore } from "@/key/store";

import { createMemoryHarness } from "@tests/memory/fakes";

const store = createKeyStore();
const noop = () => undefined;
const memory = createMemoryHarness().ports;

describe("KeyScreen", () => {
  test("shows the Spanish setup form with a provider selector, password field and Gemini key link", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store,
        memory,
        language: "es-AR",
        provider: "gemini",
        onProviderChange: noop,
        onLanguageChange: noop,
      }),
    );
    expect(markup).toContain('type="password"');
    expect(markup).toContain('href="https://aistudio.google.com/apikey"');
    expect(markup).toContain('value="gemini"');
    expect(markup).toContain('value="openai"');
    expect(markup).toContain("Recordar en este dispositivo");
    expect(markup).toContain("van directo a Google");
    expect(markup).toContain("hacerlos ver por personas. Desde los 18 años");
    expect(markup).toContain('type="radio"');
    expect(markup).not.toContain("<select");
    expect(markup).not.toContain("Volver a");
  });

  test("says what Ovr does, what Gemini costs and where to get the key before the field", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store,
        memory,
        language: "en-US",
        provider: "gemini",
        onProviderChange: noop,
        onLanguageChange: noop,
      }),
    );

    expect(markup).toContain("Point your camera and ask");
    expect(markup).toContain("Send feedback");
    expect(markup).toContain("free plan with a small daily quota");
    expect(markup.indexOf("https://aistudio.google.com/apikey")).toBeLessThan(
      markup.indexOf('type="password"'),
    );
  });

  test("folds the data and cost notes under an honest summary above the form", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store,
        memory,
        language: "en-US",
        provider: "gemini",
        onProviderChange: noop,
        onLanguageChange: noop,
      }),
    );

    expect(markup.indexOf("people may see them. Ages 18 and up")).toBeLessThan(
      markup.indexOf("go straight to Google"),
    );
    expect(markup.indexOf("</details>")).toBeLessThan(markup.indexOf("<form"));
    expect(markup).toContain("set a spending limit");
    expect(markup).toContain("on this device and shares them with the provider when you talk");
  });

  test("offers a way back to the provider that has a key", () => {
    const storeWithGemini = createKeyStore();
    storeWithGemini.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: false });

    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store: storeWithGemini,
        memory,
        language: "en-US",
        provider: "openai",
        onProviderChange: noop,
        onLanguageChange: noop,
      }),
    );

    expect(markup).toContain("Back to Gemini");
  });

  test("shows the OpenAI key setup when OpenAI is selected", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyScreen, {
        store,
        memory,
        language: "en-US",
        provider: "openai",
        onProviderChange: noop,
        onLanguageChange: noop,
      }),
    );
    expect(markup).toContain("Your OpenAI key");
    expect(markup).toContain("go straight to OpenAI");
    expect(markup).not.toContain("straight to Google");
    expect(markup.indexOf("go straight to OpenAI")).toBeLessThan(markup.indexOf("<form"));
    expect(markup).toContain("https://platform.openai.com/api-keys");
    expect(markup).toContain("Remember on this device");
  });
});
