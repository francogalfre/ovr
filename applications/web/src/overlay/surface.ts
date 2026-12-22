import type { PixelSize } from "@ovr/contracts/overlay/schema";

export function resizeCanvasSurface(
  canvas: HTMLCanvasElement,
  displaySize: PixelSize,
  devicePixelRatio: number,
): PixelSize {
  const widthInPixels = Math.max(1, Math.round(displaySize.width * devicePixelRatio));
  const heightInPixels = Math.max(1, Math.round(displaySize.height * devicePixelRatio));

  if (canvas.width !== widthInPixels) {
    canvas.width = widthInPixels;
  }

  if (canvas.height !== heightInPixels) {
    canvas.height = heightInPixels;
  }

  return { width: widthInPixels, height: heightInPixels };
}
