// Loads one hand model into the common frame and poses its bones.
import { Bone, Group, Matrix4, Skeleton as BoneSet, SkinnedMesh, Vector3 } from "three";
import type { BufferGeometry, Material, Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import type { HandSide } from "@ovr/contracts/hands/schema";

import { canonicalMatrix } from "@ovr/drawing/hands/canonical";
import { paintDetails } from "@ovr/drawing/hands/model/details";
import { smoothGeometry } from "@ovr/drawing/hands/model/smooth";
import { listWristLoop } from "@ovr/drawing/hands/model/wrist";
import type { Pose } from "@ovr/drawing/hands/pose";
import { readJoint } from "@ovr/drawing/hands/skeleton";
import type { Skeleton } from "@ovr/drawing/hands/skeleton";
import { solvePose } from "@ovr/drawing/hands/solve";

export type HandAsset = {
  readonly skeleton: Skeleton;
  readonly geometry: BufferGeometry;
  readonly order: readonly string[];
  readonly loop: readonly Vector3[];
};

export type HandRig = { readonly group: Group; pose: (pose: Pose) => void };

export async function loadHandAsset(url: string, side: HandSide): Promise<HandAsset> {
  const gltf = await new GLTFLoader().loadAsync(url);

  gltf.scene.updateMatrixWorld(true);

  return prepareAsset(findSkinnedMesh(gltf.scene), side);
}

function findSkinnedMesh(root: Object3D): SkinnedMesh {
  const found: SkinnedMesh[] = [];

  root.traverse((node) => {
    if (node instanceof SkinnedMesh) {
      found.push(node);
    }
  });

  const [mesh] = found;

  if (mesh === undefined) {
    throw new Error("The hand model has no skinned mesh");
  }

  return mesh;
}

function prepareAsset(source: SkinnedMesh, side: HandSide): HandAsset {
  const order = source.skeleton.bones.map((bone) => bone.name);
  const world = new Map(
    source.skeleton.bones.map((bone) => [
      bone.name,
      new Vector3().setFromMatrixPosition(bone.matrixWorld),
    ]),
  );
  const canonical = canonicalMatrix(world, side);
  const joints = new Map(
    [...world].map(([name, position]) => [name, position.applyMatrix4(canonical)]),
  );
  const geometry = source.geometry.clone();

  geometry.applyMatrix4(source.matrixWorld.clone().premultiply(canonical));

  const skeleton = { side, joints };
  const smoothed = smoothGeometry(geometry);

  paintDetails(smoothed, skeleton, order);

  return { skeleton, geometry: smoothed, order, loop: listWristLoop(smoothed) };
}

export function createHandRig(asset: HandAsset, material: Material): HandRig {
  const rest = asset.order.map((name) => readJoint(asset.skeleton.joints, name));
  const bones = rest.map((position) => {
    const bone = new Bone();

    bone.position.copy(position);

    return bone;
  });
  const inverses = rest.map(({ x, y, z }) => new Matrix4().makeTranslation(-x, -y, -z));
  const mesh = new SkinnedMesh(asset.geometry, material);
  const group = new Group();

  mesh.frustumCulled = false;
  mesh.bind(new BoneSet(bones, inverses), new Matrix4());
  group.add(mesh, ...bones);

  return { group, pose: (pose) => poseBones(asset, bones, pose) };
}

function poseBones(asset: HandAsset, bones: readonly Bone[], pose: Pose): void {
  const posed = solvePose(asset.skeleton, pose);

  for (const [index, name] of asset.order.entries()) {
    const solved = posed.get(name);
    const bone = bones[index];

    if (solved !== undefined && bone !== undefined) {
      bone.position.copy(solved.position);
      bone.quaternion.copy(solved.rotation);
    }
  }
}
