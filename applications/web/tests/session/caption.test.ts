import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { SessionCaption } from "@/session/caption";

describe("SessionCaption", () => {
  test("renders live caption text clamped to two lines", () => {
    const markup = renderToStaticMarkup(
      createElement(SessionCaption, { text: "Apretá el tornillo." }),
    );

    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("line-clamp-2");
    expect(markup).toContain("bg-umbra");
    expect(markup).toContain("text-corona");
    expect(markup).toContain("Apretá el tornillo.");
  });

  test("keeps an empty live region when there is no caption", () => {
    const markup = renderToStaticMarkup(createElement(SessionCaption, { text: "" }));

    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("min-h-12");
    expect(markup).not.toContain("line-clamp-2");
  });
});
