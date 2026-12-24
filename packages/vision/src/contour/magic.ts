import { InteractiveSegmenter } from "@mediapipe/tasks-vision";
import loaderPath from "@mediapipe/tasks-vision/vision_wasm_module_internal.js?url";
import binaryPath from "@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url";

import { MODEL_PATH } from "@ovr/vision/contour/limits";
import type {
  ConfidenceMask,
  ModelReader,
  PointSegmenter,
  Position,
  Probability,
} from "@ovr/vision/contour/schema";

export async function loadModel(): Promise<ModelReader> {
  const fileset = { wasmLoaderPath: loaderPath, wasmBinaryPath: binaryPath };
  const segmenter = await InteractiveSegmenter.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_PATH, delegate: "CPU" },
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });

  return (image, point) => readProbability(segmenter, image, point);
}

export function readProbability(
  segmenter: PointSegmenter,
  image: ImageData,
  point: Position,
): Probability | null {
  const masks: Probability[] = [];

  segmenter.segment(image, { keypoint: point }, ({ confidenceMasks }) => {
    const mask = confidenceMasks?.at(-1);

    if (mask !== undefined) {
      masks.push(copyMask(mask));
    }
  });

  return masks[0] ?? null;
}

function copyMask(mask: ConfidenceMask): Probability {
  const values = Float32Array.from(mask.getAsFloat32Array());

  return { width: mask.width, height: mask.height, values };
}
