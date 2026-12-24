import { describe, expect, test } from "bun:test";

import { cutOutline } from "@ovr/vision/contour/outline";
import { buildWorkingView } from "@ovr/vision/contour/region";
import type { OutlineTarget, Rectangle } from "@ovr/vision/contour/schema";

import { paintPicture } from "@ovr/vision/tests/contour/pictures";

const SIZE = 100;

const SQUARE: Rectangle = { left: 30, top: 30, right: 70, bottom: 70 };

function cut(patches: readonly Rectangle[], target: OutlineTarget): [number, number][] | null {
  const request = { imageWidth: SIZE, imageHeight: SIZE, target };
  const view = buildWorkingView(request);

  if (view === null) {
    return null;
  }

  const scale = view.width / (view.crop.right - view.crop.left);
  const image = paintPicture({
    width: view.width,
    height: view.height,
    patches: patches.map((patch) => ({
      left: (patch.left - view.crop.left) * scale,
      top: (patch.top - view.crop.top) * scale,
      right: (patch.right - view.crop.left) * scale,
      bottom: (patch.bottom - view.crop.top) * scale,
    })),
  });

  return cutOutline(image, view, request);
}

function readBounds(points: readonly [number, number][]): number[] {
  const vertical = points.map(([y]) => y);
  const horizontal = points.map(([, x]) => x);

  return [
    Math.min(...vertical),
    Math.min(...horizontal),
    Math.max(...vertical),
    Math.max(...horizontal),
  ];
}

describe("cutOutline", () => {
  test("follows an object that the box only roughly covers", () => {
    const outline = cut([SQUARE], { box: [310, 310, 690, 690], point: [500, 500] });
    const [top = 0, left = 0, bottom = 0, right = 0] = readBounds(outline ?? []);

    expect(outline?.length).toBeGreaterThanOrEqual(8);
    expect(outline?.length).toBeLessThanOrEqual(40);
    expect(Math.abs(top - 300)).toBeLessThan(20);
    expect(Math.abs(left - 300)).toBeLessThan(20);
    expect(Math.abs(bottom - 700)).toBeLessThan(20);
    expect(Math.abs(right - 700)).toBeLessThan(20);
  });

  test("gives up when the object cannot be told from its surroundings", () => {
    expect(cut([], { box: [300, 300, 700, 700], point: [500, 500] })).toBeNull();
  });

  test("gives up when only a small part of the box is cut", () => {
    const corner = { left: 45, top: 45, right: 55, bottom: 55 };

    expect(cut([corner], { box: [300, 300, 700, 700], point: [500, 500] })).toBeNull();
  });

  test("gives up when the color runs far past the box", () => {
    const sheet = { left: 0, top: 0, right: SIZE, bottom: SIZE };

    expect(cut([sheet], { box: [350, 350, 650, 650], point: [500, 500] })).toBeNull();
  });

  test("gives up on an empty box", () => {
    expect(cut([SQUARE], { box: [500, 500, 500, 500], point: [500, 500] })).toBeNull();
  });
});
