import { Box3, Vector3 } from "three";
import type { Object3D } from "three";

const SMALLEST_EXTENT = 0.01;

const FLAT_EXTENT_COUNT = 2;

export function hasDrawableBounds(model: Object3D): boolean {
  const size = new Box3().setFromObject(model).getSize(new Vector3()).toArray();
  const extents = size.filter((extent) => extent > SMALLEST_EXTENT);

  return size.every(Number.isFinite) && extents.length >= FLAT_EXTENT_COUNT;
}
