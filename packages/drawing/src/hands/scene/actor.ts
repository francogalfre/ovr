// One hand on one thing: its model, arm, tool and motion, placed where the thing is now.
import { Group, Mesh } from "three";

import { buildCue } from "@ovr/drawing/hands/cue";
import { buildGrasp } from "@ovr/drawing/hands/grasp";
import { createArm } from "@ovr/drawing/hands/model/arm";
import { createHandRig } from "@ovr/drawing/hands/model/rig";
import { buildTool } from "@ovr/drawing/hands/model/tools";
import { buildMotion } from "@ovr/drawing/hands/motion/build";
import type { HandState } from "@ovr/drawing/hands/motion/schema";
import { placeTarget } from "@ovr/drawing/hands/place";
import { buildOccluder } from "@ovr/drawing/hands/scene/occluder";
import type { Actor, ActorRequest, HandPlacement } from "@ovr/drawing/hands/scene/schema";

export function buildActor(request: ActorRequest): Actor {
  const { placement, picture, asset, ghost } = request;
  const { action } = placement;
  const box = {
    x: placement.center.x - placement.widthInPixels / 2,
    y: placement.center.y - placement.heightInPixels / 2,
    width: placement.widthInPixels,
    height: placement.heightInPixels,
  };
  const { pixelsPerMeter, target } = placeTarget({
    action,
    box,
    picture,
    pixelsPerMeter: request.pixelsPerMeter,
  });
  const grasp = buildGrasp({ skeleton: asset.skeleton, action, radius: target.radius });
  const skins = [
    ghost.createSkin("hand"),
    ghost.createSkin("limb"),
    ghost.createSkin("blade"),
  ] as const;
  const rig = createHandRig(asset, skins[0].material);
  const arm = createArm(skins[1].material, asset.loop);
  const mover = new Group().add(
    rig.group,
    arm.mesh,
    buildTool(grasp, skins[1].material, skins[2].material),
  );
  const occluder = buildOccluder(action.movement, target);

  return {
    entry: placement,
    anchor: new Group().add(mover),
    shade: occluder === null ? new Group() : new Group().add(occluder),
    mover,
    rig,
    arm,
    skins,
    motion: buildMotion({ action, grasp, target, atLeastSeconds: request.atLeastSeconds }),
    cue: buildCue(action, target),
    pixelsPerMeter,
    widthInPixels: placement.widthInPixels,
  };
}

export function placeActor(actor: Actor, placement: HandPlacement, canvasHeight: number): number {
  const scale = actor.pixelsPerMeter * (placement.widthInPixels / actor.widthInPixels);

  for (const group of [actor.anchor, actor.shade]) {
    group.position.set(placement.center.x, canvasHeight - placement.center.y, 0);
    group.rotation.z = -placement.turnInRadians;
    group.scale.setScalar(scale);
  }

  return scale;
}

export function poseActor(actor: Actor, state: HandState, opacity: number): void {
  actor.mover.position.copy(state.position);
  actor.mover.quaternion.copy(state.rotation);
  actor.rig.pose(state.pose);
  actor.arm.aim(
    state.elbow.clone().sub(state.position).applyQuaternion(state.rotation.clone().invert()),
  );

  for (const skin of actor.skins) {
    skin.fade(opacity);
  }
}

export function showActor(actor: Actor, isShown: boolean): void {
  actor.anchor.visible = isShown;
  actor.shade.visible = isShown;
}

export function disposeActor(actor: Actor): void {
  actor.anchor.removeFromParent();
  actor.shade.removeFromParent();

  for (const group of [actor.anchor, actor.shade]) {
    group.traverse((node) => {
      if (node instanceof Mesh) {
        disposeOwn(node);
      }
    });
  }

  for (const skin of actor.skins) {
    skin.material.dispose();
  }
}

function disposeOwn(mesh: Mesh): void {
  if (!mesh.geometry.hasAttribute("skinIndex")) {
    mesh.geometry.dispose();
  }
}
