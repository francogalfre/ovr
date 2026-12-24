import type { DrawingPalette } from "@ovr/drawing/overlay/schema";

export function readDrawingPalette(
  element: Element,
  readComputedStyle: (element: Element) => CSSStyleDeclaration,
): DrawingPalette {
  const computedStyle = readComputedStyle(element);
  const readInk = (name: string): string =>
    computedStyle.getPropertyValue(`--color-ink-${name}`).trim();

  return {
    white: readInk("white"),
    yellow: readInk("yellow"),
    orange: readInk("orange"),
    red: readInk("red"),
    green: readInk("green"),
    blue: readInk("blue"),
    pink: readInk("pink"),
    brown: readInk("brown"),
    outline: readInk("outline"),
    backdrop: readInk("backdrop"),
  };
}
