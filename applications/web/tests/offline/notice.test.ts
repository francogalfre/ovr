import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { OfflineNotice } from "@/offline/notice";

describe("OfflineNotice", () => {
  test("shows the connection message while offline", () => {
    const markup = renderToStaticMarkup(
      createElement(OfflineNotice, {
        isOnline: false,
        language: "es-AR",
        provider: "gemini",
      }),
    );

    expect(markup).toContain('role="status"');
    expect(markup).toContain("Sin conexión. Ovr necesita internet para hablar con Gemini.");
  });

  test("disappears when the connection returns", () => {
    const markup = renderToStaticMarkup(
      createElement(OfflineNotice, {
        isOnline: true,
        language: "es-AR",
        provider: "gemini",
      }),
    );

    expect(markup).toBe("");
  });
});
