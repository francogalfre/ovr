import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { KeyForgetButton } from "@/key/forget";
import { createKeyStore } from "@/key/store";

describe("KeyForgetButton", () => {
  test("is hidden without a key", () => {
    const store = createKeyStore();

    const markup = renderToStaticMarkup(
      createElement(KeyForgetButton, { store, language: "es-AR" }),
    );

    expect(markup).toBe("");
  });

  test("renders the forget button when a key exists", () => {
    const store = createKeyStore();
    store.saveKey({ apiKey: "AIzaSyStored", shouldRemember: false });

    const markup = renderToStaticMarkup(
      createElement(KeyForgetButton, { store, language: "es-AR" }),
    );

    expect(markup).toContain("Olvidar clave");
    expect(markup).toContain('type="button"');
  });
});
