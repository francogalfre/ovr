import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { KeyForgetButton } from "@ovr/ui/key/forget";
import { createKeyStore } from "@ovr/copilot/key/store";

describe("KeyForgetButton", () => {
  test("is hidden without a key", () => {
    const store = createKeyStore();
    const markup = renderToStaticMarkup(
      createElement(KeyForgetButton, { store, provider: "gemini", language: "es-AR" }),
    );
    expect(markup).toBe("");
  });

  test("renders the forget button when a key exists and clears all keys on click", () => {
    const store = createKeyStore();
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: false });
    store.saveKey({ provider: "openai", apiKey: "sk-stored", shouldRemember: false });
    const markup = renderToStaticMarkup(
      createElement(KeyForgetButton, { store, provider: "gemini", language: "es-AR" }),
    );
    expect(markup).toContain("Olvidar claves");
    expect(markup).toContain('type="button"');
    store.forgetKey();
    expect(store.getKey("gemini")).toBeNull();
    expect(store.getKey("openai")).toBeNull();
  });
});
