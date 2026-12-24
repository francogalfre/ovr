import { CanvasTexture, Sprite, SpriteMaterial, SRGBColorSpace } from "three";

import type { RoomSign } from "@/room/schema/paint";

const SIGN_WIDTH_IN_PIXELS = 96;

const SIGN_HEIGHT_IN_PIXELS = 32;

const DOT_RADIUS_IN_PIXELS = 7;

const DOT_POSITIONS = [24, 48, 72] as const;

const DOT_LINE_WIDTH_IN_PIXELS = 3;

export function buildRoomSign(): RoomSign {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = SIGN_WIDTH_IN_PIXELS;
  canvas.height = SIGN_HEIGHT_IN_PIXELS;

  if (context !== null) {
    drawDots(context);
  }

  const map = new CanvasTexture(canvas);

  map.colorSpace = SRGBColorSpace;

  const sprite = new Sprite(new SpriteMaterial({ map, sizeAttenuation: false, depthTest: false }));

  sprite.center.set(0.5, 0.5);

  return { sprite, aspect: SIGN_WIDTH_IN_PIXELS / SIGN_HEIGHT_IN_PIXELS };
}

function drawDots(context: CanvasRenderingContext2D): void {
  const styles = getComputedStyle(document.documentElement);

  context.lineWidth = DOT_LINE_WIDTH_IN_PIXELS;
  context.strokeStyle = styles.getPropertyValue("--color-ink-backdrop");
  context.fillStyle = styles.getPropertyValue("--color-ink-white");

  for (const horizontal of DOT_POSITIONS) {
    context.beginPath();
    context.arc(horizontal, SIGN_HEIGHT_IN_PIXELS / 2, DOT_RADIUS_IN_PIXELS, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }
}
