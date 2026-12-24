import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SessionHeader } from "@ovr/ui/session/header";

describe("SessionHeader", () => {
  test("shows only a close button at the top with a large target and visible focus", () => {
    const markup = renderToStaticMarkup(
      createElement(SessionHeader, {
        label: "Cerrar conversación",
        onClose: () => {},
      }),
    );

    expect(markup).toContain("<header");
    expect(markup).toContain('aria-label="Cerrar conversación"');
    expect(markup).toContain('type="button"');
    expect(markup).toContain("size-11");
    expect(markup).toContain("focus-visible:outline");
    expect(markup).not.toContain("Ajustes");
    expect(markup).not.toContain("Proveedor");
    expect(markup).not.toContain("Idioma");
    expect(markup).not.toContain("XR Engine");
  });
});
