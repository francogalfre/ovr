import { describe, expect, test } from "bun:test";

import { readProbability } from "@ovr/vision/contour/magic";
import type { PointSegmenter, Position } from "@ovr/vision/contour/schema";

function createImage(): ImageData {
  return {
    data: new Uint8ClampedArray(16),
    width: 2,
    height: 2,
    colorSpace: "srgb",
  };
}

describe("readProbability", () => {
  test("copies the last confidence mask and passes the point through", () => {
    const receivedPoints: Position[] = [];
    const values = Float32Array.from([0.1, 0.2, 0.3, 0.4]);
    const segmenter: PointSegmenter = {
      segment(_image, region, callback) {
        receivedPoints.push(region.keypoint);
        callback({
          confidenceMasks: [
            { width: 1, height: 1, getAsFloat32Array: () => new Float32Array([0]) },
            { width: 2, height: 2, getAsFloat32Array: () => values },
          ],
        });
      },
    };

    const probability = readProbability(segmenter, createImage(), { x: 0.25, y: 0.75 });

    expect(receivedPoints).toEqual([{ x: 0.25, y: 0.75 }]);
    expect(probability).toEqual({
      width: 2,
      height: 2,
      values: Float32Array.from([0.1, 0.2, 0.3, 0.4]),
    });
  });

  test("returns null when the model gives no mask", () => {
    const segmenter: PointSegmenter = {
      segment(_image, _region, callback) {
        callback({});
      },
    };

    expect(readProbability(segmenter, createImage(), { x: 0.5, y: 0.5 })).toBeNull();
  });
});
