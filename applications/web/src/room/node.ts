import { Box3, Vector3 } from "three";

import { buildSolidNode, disposeSolidNode } from "@ovr/drawing/solid/node";

import type { RoomNode, RoomPlacement } from "@/room/schema/paint";
import { buildRoomSign } from "@/room/sign";
import { buildNameTag } from "@/room/tag";

export function buildRoomNode(placement: RoomPlacement): RoomNode {
  if (placement.isBuilding) {
    const sign = buildRoomSign();

    return { kind: "sign", model: placement.model, sign: sign.sprite, aspect: sign.aspect };
  }

  const node = buildSolidNode(placement.model, 0);
  const nameTag = buildNameTag(placement.label);

  node.spin.parent?.rotation.set(0, 0, 0);
  node.anchor.updateMatrixWorld(true);

  const size = new Box3().setFromObject(placement.model).getSize(new Vector3());

  return {
    kind: "solid",
    model: placement.model,
    node,
    tag: nameTag.sprite,
    aspect: nameTag.aspect,
    extent: Math.max(size.x, size.y, size.z),
    height: size.y,
  };
}

export function positionRoomNode(roomNode: RoomNode, placement: RoomPlacement): void {
  const [horizontal, level, depth] = placement.spot;

  if (roomNode.kind === "sign") {
    roomNode.sign.position.set(horizontal, level, depth);
    roomNode.sign.visible = placement.isVisible;

    return;
  }

  const { node, tag, extent, height } = roomNode;
  const scale = placement.widthInUnits / extent;

  node.anchor.scale.setScalar(scale);
  node.anchor.position.set(horizontal, level + (height * scale) / 2, depth);
  node.spin.rotation.y = placement.turn;
  node.anchor.visible = placement.isVisible;
  tag.position.set(horizontal, level + height * scale, depth);
  tag.visible = placement.isVisible;
}

export function disposeRoomNode(roomNode: RoomNode): void {
  if (roomNode.kind === "sign") {
    roomNode.sign.removeFromParent();
    roomNode.sign.material.map?.dispose();
    roomNode.sign.material.dispose();

    return;
  }

  disposeSolidNode(roomNode.node);
  roomNode.tag.removeFromParent();
  roomNode.tag.material.map?.dispose();
  roomNode.tag.material.dispose();
}
