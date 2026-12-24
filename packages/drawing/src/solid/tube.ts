import { CatmullRomCurve3, LineCurve3, SphereGeometry, TubeGeometry, Vector3 } from "three";
import type { BufferGeometry, Curve } from "three";

import type { TubeRequest } from "@ovr/drawing/solid/schema";

const SEGMENTS_PER_SPAN = 8;

export function buildTubeGeometries(request: TubeRequest): BufferGeometry[] {
  const points = request.points.map(([x, y, z]) => new Vector3(x, y, z));

  if (points.every((point) => point.equals(points[0] ?? point))) {
    return [];
  }

  const joints = request.isSmooth ? [points[0], points.at(-1)] : points;

  return [
    ...buildSpans(points, request),
    ...joints.flatMap((joint) => (joint === undefined ? [] : [buildJoint(joint, request)])),
  ];
}

function buildSpans(points: Vector3[], request: TubeRequest): BufferGeometry[] {
  if (request.isSmooth) {
    const segments = (points.length - 1) * SEGMENTS_PER_SPAN;

    return [buildSpan(new CatmullRomCurve3(points), segments, request)];
  }

  return points.slice(1).flatMap((end, index) => {
    const start = points[index];

    return start === undefined || start.equals(end)
      ? []
      : [buildSpan(new LineCurve3(start, end), 1, request)];
  });
}

function buildSpan(curve: Curve<Vector3>, segments: number, request: TubeRequest): BufferGeometry {
  const { thickness, radialSegments } = request;

  return new TubeGeometry(curve, segments, thickness / 2, radialSegments);
}

function buildJoint(point: Vector3, { thickness, radialSegments }: TubeRequest): BufferGeometry {
  return new SphereGeometry(thickness / 2, radialSegments, radialSegments / 2).translate(
    point.x,
    point.y,
    point.z,
  );
}
