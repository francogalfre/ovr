import { Box3, Vector3 } from "three";

import { buildNameTag } from "@/room/tag";
import type { RoomNode, RoomPlacement } from "@/room/schema/paint";
import { buildSolidNode, disposeSolidNode } from "@/solid/node";

export function buildRoomNode({ model, label }: RoomPlacement): RoomNode {
  const node = buildSolidNode(model);
  const nameTag = buildNameTag(label);

  node.spin.parent?.rotation.set(0, 0, 0);
  node.anchor.updateMatrixWorld(true);

  const size = new Box3().setFromObject(node.spin).getSize(new Vector3());

  return {
    node,
    tag: nameTag.sprite,
    aspect: nameTag.aspect,
    extent: Math.max(size.x, size.y, size.z),
    height: size.y,
  };
}

export function positionRoomNode(roomNode: RoomNode, placement: RoomPlacement): void {
  const { node, tag, extent, height } = roomNode;
  const [horizontal, level, depth] = placement.spot;
  const scale = placement.widthInUnits / extent;

  node.anchor.scale.setScalar(scale);
  node.anchor.position.set(horizontal, level + (height * scale) / 2, depth);
  node.spin.rotation.y = placement.turn;
  node.anchor.visible = placement.isVisible;
  tag.position.set(horizontal, level + height * scale, depth);
  tag.visible = placement.isVisible;
}

export function disposeRoomNode({ node, tag }: RoomNode): void {
  disposeSolidNode(node);
  tag.removeFromParent();
  tag.material.map?.dispose();
  tag.material.dispose();
}
