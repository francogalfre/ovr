import {
  Box3,
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";

import type { RoomPanel } from "@ovr/drawing/room/geometry";
import { paintPanel } from "@ovr/drawing/room/texture";
import { buildSolidNode, disposeSolidNode } from "@ovr/drawing/solid/node";

import type { RoomNode, RoomPlacement } from "@/room/schema/paint";
import { buildRoomSign } from "@/room/sign";
import { buildNameTag } from "@/room/tag";

export function buildRoomNode(placement: RoomPlacement): RoomNode {
  if (placement.panel !== null) {
    return buildPanelNode(placement.model, placement.panel);
  }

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

  if (roomNode.kind === "panel") {
    positionPanel(roomNode, placement);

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

  if (roomNode.kind === "panel") {
    roomNode.mesh.removeFromParent();
    roomNode.mesh.geometry.dispose();
    roomNode.mesh.material.map?.dispose();
    roomNode.mesh.material.dispose();

    return;
  }

  disposeSolidNode(roomNode.node);
  roomNode.tag.removeFromParent();
  roomNode.tag.material.map?.dispose();
  roomNode.tag.material.dispose();
}

function buildPanelNode(model: RoomPlacement["model"], panel: RoomPanel): RoomNode {
  const map = new CanvasTexture(paintPanel(panel, document));
  const aspect = panel.widthInPixels / panel.heightInPixels;

  map.colorSpace = SRGBColorSpace;

  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const mesh = new Mesh(new PlaneGeometry(1, 1 / aspect), material);

  return { kind: "panel", model, mesh, aspect };
}

function positionPanel(
  { mesh, aspect }: Extract<RoomNode, { kind: "panel" }>,
  { spot, widthInUnits, panel, isVisible }: RoomPlacement,
): void {
  const [horizontal, level, depth] = spot;

  mesh.scale.setScalar(widthInUnits);
  mesh.position.set(horizontal, level + widthInUnits / aspect / 2, depth);

  if (panel !== null) {
    mesh.lookAt(...panel.toward);
  }

  mesh.visible = isVisible;
}
