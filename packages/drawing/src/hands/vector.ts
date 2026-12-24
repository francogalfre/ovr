import { Matrix4, Quaternion, Vector3 } from "three";

export type Basis = { readonly x: Vector3; readonly y: Vector3; readonly z: Vector3 };

export const DEGREES = Math.PI / 180;

export function buildBasis(along: Vector3, dorsalHint: Vector3): Basis {
  const y = along.clone().normalize();
  const z = dorsalHint.clone().addScaledVector(y, -dorsalHint.dot(y)).normalize();

  return { x: new Vector3().crossVectors(y, z), y, z };
}

export function quaternionOf(basis: Basis): Quaternion {
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(basis.x, basis.y, basis.z));
}

export function turnBasis(basis: Basis, axis: Vector3, angle: number): Basis {
  const turn = new Quaternion().setFromAxisAngle(axis, angle);

  return {
    x: basis.x.clone().applyQuaternion(turn),
    y: basis.y.clone().applyQuaternion(turn),
    z: basis.z.clone().applyQuaternion(turn),
  };
}

export function smoothstep(low: number, high: number, at: number): number {
  const ratio = Math.min(1, Math.max(0, (at - low) / (high - low)));

  return ratio * ratio * (3 - 2 * ratio);
}

export function ease(ratio: number): number {
  const clamped = Math.min(1, Math.max(0, ratio));

  return clamped * clamped * clamped * (10 - 15 * clamped + 6 * clamped * clamped);
}
