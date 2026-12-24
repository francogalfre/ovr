import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { RoomCredit } from "@/room/credit";

describe("RoomCredit", () => {
  test("shows one short attribution line that links to the full license", () => {
    const markup = renderToStaticMarkup(createElement(RoomCredit));

    expect(markup).toContain("XR Engine by Niantic Spatial, © 2026");
    expect(markup).toContain('href="/room/1.0.0/LICENSE.txt"');
    expect(markup).not.toContain("<br");
  });
});
