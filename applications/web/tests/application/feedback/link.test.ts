import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { FeedbackLink } from "@/application/feedback/link";

describe("FeedbackLink", () => {
  test("opens the form in a new tab without giving it access to the app", () => {
    const markup = renderToStaticMarkup(
      createElement(FeedbackLink, { provider: "gemini", language: "es" }),
    );

    expect(markup).toContain("Enviar comentarios");
    expect(markup).toContain('target="_blank"');
    expect(markup).toContain('rel="noopener noreferrer"');
    expect(markup).toContain("template=feedback.yml");
  });

  test("reads in English when the app is in English", () => {
    const markup = renderToStaticMarkup(
      createElement(FeedbackLink, { provider: "openai", language: "en-US" }),
    );

    expect(markup).toContain("Send feedback");
  });
});
