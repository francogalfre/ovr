// The two canvases the hands are painted on: WebGL for the hands and 2D for the arrow.
import { PerspectiveCamera, WebGLRenderer } from "three";

import type { PixelSize } from "@ovr/contracts/overlay/schema";

import type { HandsStageEnvironment } from "@ovr/drawing/hands/scene/schema";

const FIELD_OF_VIEW_IN_DEGREES = 24;

const MAXIMUM_PIXEL_RATIO = 1.5;

const CANVAS_CLASS = "absolute inset-0 size-full";

export type Surfaces = {
  renderer: WebGLRenderer;
  camera: PerspectiveCamera;
  flat: CanvasRenderingContext2D;
  ratio: number;
  resize: (size: PixelSize) => void;
  dispose: () => void;
};

export function createSurfaces(
  container: HTMLElement,
  environment: HandsStageEnvironment,
): Surfaces {
  const canvas = environment.document.createElement("canvas");
  const flat = canvas.getContext("2d");
  const camera = new PerspectiveCamera(FIELD_OF_VIEW_IN_DEGREES);
  const ratio = Math.min(environment.pixelRatio, MAXIMUM_PIXEL_RATIO);

  if (flat === null) {
    throw new Error("The arrow canvas has no 2D context");
  }

  const renderer = new WebGLRenderer({ alpha: true, premultipliedAlpha: true });

  const reportLoss = (event: Event): void => {
    event.preventDefault();
    environment.onContextLost();
  };

  renderer.domElement.addEventListener("webglcontextlost", reportLoss);
  renderer.domElement.className = CANVAS_CLASS;
  canvas.className = CANVAS_CLASS;
  container.append(renderer.domElement, canvas);

  return {
    renderer,
    camera,
    flat,
    ratio,
    resize: (size) => {
      renderer.setSize(Math.round(size.width * ratio), Math.round(size.height * ratio), false);
      canvas.width = Math.round(size.width * ratio);
      canvas.height = Math.round(size.height * ratio);
      flat.setTransform(ratio, 0, 0, ratio, 0, 0);
      frameCamera(camera, size);
    },
    dispose: () => {
      renderer.domElement.removeEventListener("webglcontextlost", reportLoss);
      renderer.dispose();

      if (!renderer.getContext().isContextLost()) {
        renderer.forceContextLoss();
      }

      renderer.domElement.remove();
      canvas.remove();
    },
  };
}

function frameCamera(camera: PerspectiveCamera, { width, height }: PixelSize): void {
  const distance = height / 2 / Math.tan((FIELD_OF_VIEW_IN_DEGREES * Math.PI) / 360);

  camera.aspect = width / height;
  camera.near = distance * 0.5;
  camera.far = distance * 2;
  camera.position.set(width / 2, height / 2, distance);
  camera.updateProjectionMatrix();
}
