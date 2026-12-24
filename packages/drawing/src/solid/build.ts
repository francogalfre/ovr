import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { hasDrawableBounds } from "@ovr/drawing/solid/bounds";
import { buildPieceGroup } from "@ovr/drawing/solid/mesh";
import type { SolidSource } from "@ovr/drawing/solid/schema";

export async function buildModel(
  source: SolidSource,
  readColor: (name: string) => string,
): Promise<Object3D> {
  const model =
    source.kind === "pieces"
      ? buildPieceGroup(source.pieces, readColor)
      : await loadModel(source.path);

  if (!hasDrawableBounds(model)) {
    throw new Error("The solid has no size to draw");
  }

  return model;
}

async function loadModel(path: string): Promise<Object3D> {
  const loaded = await new GLTFLoader().loadAsync(`/models/${path}.glb`);

  return loaded.scene;
}
