import type { RoomPanel } from "@ovr/drawing/room/geometry";
import { renderSketch } from "@ovr/drawing/overlay/kinds/sketch";
import { readDrawingPalette } from "@ovr/drawing/overlay/theme";

const PIXEL_RATIO = 2;

const SKETCH_SIZE = 1000;

export function paintPanel(panel: RoomPanel, document: Document): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const { widthInPixels, heightInPixels, sideInPixels, figure } = panel;

  canvas.width = Math.ceil(widthInPixels * PIXEL_RATIO);
  canvas.height = Math.ceil(heightInPixels * PIXEL_RATIO);

  const surface = canvas.getContext("2d");

  if (surface === null) {
    return canvas;
  }

  const videoSize = { width: sideInPixels, height: sideInPixels };

  surface.scale(PIXEL_RATIO, PIXEL_RATIO);
  surface.translate((widthInPixels - sideInPixels) / 2, 0);
  surface.translate(0, (sideInPixels * 0.12) / 2);
  renderSketch(
    { ...figure, center: { x: SKETCH_SIZE / 2, y: SKETCH_SIZE / 2 }, size: SKETCH_SIZE },
    {
      surface,
      projection: { canvasSize: videoSize, videoSize, isMirrored: false },
      palette: readDrawingPalette(document.documentElement, getComputedStyle),
      createPath: (path) => new Path2D(path),
      progress: 1,
    },
  );

  return canvas;
}
