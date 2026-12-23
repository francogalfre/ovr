import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from "three";

import type { NameTagText } from "@/room/schema/paint";

const FONT_SIZE_IN_PIXELS = 30;

const PADDING_IN_PIXELS = 18;

const HEIGHT_IN_PIXELS = 56;

export function buildNameTag(text: string): Sprite {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const font = `500 ${FONT_SIZE_IN_PIXELS}px "Geist Variable", sans-serif`;

  if (context !== null) {
    context.font = font;
    canvas.width = Math.ceil(context.measureText(text).width) + 2 * PADDING_IN_PIXELS;
    canvas.height = HEIGHT_IN_PIXELS;
    drawNameTag(context, { text, font });
  }

  const map = new CanvasTexture(canvas);

  map.colorSpace = SRGBColorSpace;

  const sprite = new Sprite(new SpriteMaterial({ map, sizeAttenuation: false, depthTest: false }));

  sprite.center.set(0.5, 0);
  sprite.userData["aspect"] = canvas.width / canvas.height;

  return sprite;
}

function drawNameTag(context: CanvasRenderingContext2D, request: NameTagText): void {
  const { width, height } = context.canvas;
  const styles = getComputedStyle(document.documentElement);

  context.fillStyle = styles.getPropertyValue("--color-ink-backdrop");
  context.beginPath();
  context.roundRect(0, 0, width, height, height / 2);
  context.fill();
  context.font = request.font;
  context.fillStyle = styles.getPropertyValue("--color-ink-white");
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(request.text, width / 2, height / 2);
}
