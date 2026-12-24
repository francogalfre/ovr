import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SessionCaption } from "@ovr/ui/session/caption";

describe("SessionCaption", () => {
  test("renders error text clamped to two lines", () => {
    const markup = renderToStaticMarkup(
      createElement(SessionCaption, { text: "La clave no es válida." }),
    );

    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("line-clamp-2");
    expect(markup).toContain("bg-umbra");
    expect(markup).toContain("text-corona");
    expect(markup).toContain("La clave no es válida.");
  });

  test("keeps an empty live region when there is no error", () => {
    const markup = renderToStaticMarkup(createElement(SessionCaption, { text: "" }));

    expect(markup).toContain('aria-live="polite"');
    expect(markup).not.toContain("min-h-12");
    expect(markup).not.toContain("line-clamp-2");
  });
});
