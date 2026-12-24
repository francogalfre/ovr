import type { PixelPoint } from "@ovr/contracts/overlay/schema";

export function turnPoint(point: PixelPoint, center: PixelPoint, angle: number): PixelPoint {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const x = point.x - center.x;
  const y = point.y - center.y;

  return { x: center.x + x * cosine - y * sine, y: center.y + x * sine + y * cosine };
}

export function measureAngleBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
