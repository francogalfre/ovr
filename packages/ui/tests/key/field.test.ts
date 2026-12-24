import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { KeyField } from "@ovr/ui/key/field";
import { KeyRemember } from "@ovr/ui/key/remember";

const LINK = { text: "Conseguir", url: "https://aistudio.google.com/apikey" };

describe("KeyField", () => {
  test("shows a hidden label, a password field and the key link under it", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyField, {
        label: "Clave de API",
        placeholder: "Pegá tu clave de Gemini",
        link: LINK,
        draftKey: "",
        errorMessage: "",
        onDraftKeyChange: () => {},
      }),
    );

    expect(markup).toContain('class="sr-only">Clave de API</label>');
    expect(markup).toContain('type="password"');
    expect(markup).toContain('placeholder="Pegá tu clave de Gemini"');
    expect(markup).toContain('href="https://aistudio.google.com/apikey"');
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain("Conseguir");
    expect(markup.indexOf("<a ")).toBeGreaterThan(markup.indexOf("<input"));
    expect(markup).not.toContain("underline");
  });

  test("keeps the link while a key is typed and shows one error line", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyField, {
        label: "Clave de API",
        placeholder: "Pegá tu clave de Gemini",
        link: LINK,
        draftKey: "sk-fake-0000",
        errorMessage: "La clave de Gemini debe empezar con AQ. o AIza.",
        onDraftKeyChange: () => {},
      }),
    );

    expect(markup).toContain("https://aistudio.google.com/apikey");
    expect(markup).toContain('role="alert"');
    expect(markup).toContain("La clave de Gemini debe empezar con AQ. o AIza.");
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="key-error"');
  });
});

describe("KeyRemember", () => {
  test("renders an unchecked checkbox with its label", () => {
    const markup = renderToStaticMarkup(
      createElement(KeyRemember, {
        label: "Recordar en este dispositivo",
        isChecked: false,
        onCheckedChange: () => {},
      }),
    );

    expect(markup).toContain('type="checkbox"');
    expect(markup).not.toContain("checked");
    expect(markup).toContain("Recordar en este dispositivo");
  });
});
