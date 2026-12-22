import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ChoiceGroup } from "@/choice/group";

describe("ChoiceGroup", () => {
  test("renders a keyboard accessible radio group without the signal color", () => {
    const markup = renderToStaticMarkup(
      createElement(ChoiceGroup<"a" | "b">, {
        legend: "Pick",
        name: "pick",
        choices: [
          { value: "a", label: "First" },
          { value: "b", label: "Second" },
        ],
        selected: "b",
        variant: "wide",
        onSelect: () => {},
      }),
    );

    expect(markup).toContain("<fieldset");
    expect(markup).toContain("Pick</legend>");
    expect(markup.match(/type="radio"/g)?.length).toBe(2);
    expect(markup).toContain('checked="" value="b"');
    expect(markup).toContain("peer-focus-visible:outline");
    expect(markup).not.toContain("signal");
  });
});
