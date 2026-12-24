import { rotate } from "@ovr/drawing/room/cast";
import type { RoomAnchor, RoomPose, RoomVector } from "@ovr/drawing/room/geometry";

export type CarryRequest = {
  anchors: readonly RoomAnchor[];
  from: RoomPose;
  to: RoomPose;
};

type Turn = {
  from: RoomVector;
  to: RoomVector;
  angle: number;
};

export function carryAnchors({ anchors, from, to }: CarryRequest): RoomAnchor[] {
  const angle = readHeading(to) - readGroupAzimuth(anchors, from.position);
  const turn: Turn = { from: from.position, to: to.position, angle };

  return anchors.map((anchor) => carryAnchor(anchor, turn));
}

function carryAnchor(anchor: RoomAnchor, turn: Turn): RoomAnchor {
  const carried: RoomAnchor = {
    ...anchor,
    spot: carryPoint(anchor.spot, turn),
    turn: anchor.turn + turn.angle,
  };

  if (anchor.panel !== undefined) {
    carried.panel = { ...anchor.panel, toward: carryPoint(anchor.panel.toward, turn) };
  }

  return carried;
}

function carryPoint([x, y, z]: RoomVector, { from, to, angle }: Turn): RoomVector {
  const horizontal = x - from[0];
  const depth = z - from[2];

  return [
    to[0] + horizontal * Math.cos(angle) + depth * Math.sin(angle),
    to[1] + y - from[1],
    to[2] - horizontal * Math.sin(angle) + depth * Math.cos(angle),
  ];
}

function readHeading({ rotation }: RoomPose): number {
  const [x, , z] = rotate(rotation, [0, 0, -1]);

  return Math.atan2(x, z);
}

function readGroupAzimuth(anchors: readonly RoomAnchor[], origin: RoomVector): number {
  const x = anchors.reduce((sum, { spot }) => sum + spot[0] - origin[0], 0);
  const z = anchors.reduce((sum, { spot }) => sum + spot[2] - origin[2], 0);

  return Math.atan2(x, z);
}
