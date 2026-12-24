import type { PixelImage, Rectangle } from "@ovr/vision/contour/schema";

export const RED: readonly [number, number, number] = [200, 30, 30];

export const GRAY: readonly [number, number, number] = [60, 60, 60];

export type PaintRequest = {
  width: number;
  height: number;
  patches: readonly Rectangle[];
};

export function paintPicture({ width, height, patches }: PaintRequest): PixelImage {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let pixel = 0; pixel < width * height; pixel += 1) {
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    const isPainted = patches.some(
      (patch) => x >= patch.left && x < patch.right && y >= patch.top && y < patch.bottom,
    );
    const noise = (x * 7 + y * 13) % 5;

    data.set([...(isPainted ? RED : GRAY).map((channel) => channel + noise), 255], pixel * 4);
  }

  return { width, height, data };
}
