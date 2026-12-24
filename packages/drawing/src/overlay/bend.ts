import type { PixelPoint } from "@ovr/contracts/overlay/schema";

import type { PixelBox, QuadraticCurve } from "@ovr/drawing/overlay/schema";

const BISECTION_STEP_COUNT = 24;

function mix(first: PixelPoint, second: PixelPoint, share: number): PixelPoint {
  return {
    x: first.x + (second.x - first.x) * share,
    y: first.y + (second.y - first.y) * share,
  };
}

export function pointOnCurve({ from, control, to }: QuadraticCurve, share: number): PixelPoint {
  return mix(mix(from, control, share), mix(control, to, share), share);
}

export function cutCurve(curve: QuadraticCurve, share: number): QuadraticCurve {
  return {
    from: curve.from,
    control: mix(curve.from, curve.control, share),
    to: pointOnCurve(curve, share),
  };
}

function findLastShare(end: number, isBefore: (share: number) => boolean): number {
  let low = 0;
  let high = end;

  for (let step = 0; step < BISECTION_STEP_COUNT; step += 1) {
    const middle = (low + high) / 2;

    if (isBefore(middle)) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return low;
}

export function findEntryShare(curve: QuadraticCurve, box: PixelBox): number {
  return findLastShare(1, (share) => {
    const { x, y } = pointOnCurve(curve, share);

    return x < box.x || x > box.x + box.width || y < box.y || y > box.y + box.height;
  });
}

export function findShareBefore(curve: QuadraticCurve, end: number, distance: number): number {
  const tip = pointOnCurve(curve, end);

  return findLastShare(end, (share) => {
    const { x, y } = pointOnCurve(curve, share);

    return Math.hypot(tip.x - x, tip.y - y) > distance;
  });
}
