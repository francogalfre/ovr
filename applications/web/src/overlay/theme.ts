import type { DrawingPalette } from "@/overlay/schema";

export function readDrawingPalette(
  element: Element,
  readComputedStyle: (element: Element) => CSSStyleDeclaration,
): DrawingPalette {
  const computedStyle = readComputedStyle(element);

  return {
    signal: computedStyle.getPropertyValue("--color-signal").trim(),
    corona: computedStyle.getPropertyValue("--color-corona").trim(),
    error: computedStyle.getPropertyValue("--color-wrong").trim(),
    umbra: computedStyle.getPropertyValue("--color-umbra").trim(),
  };
}
