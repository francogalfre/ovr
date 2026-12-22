import type { Figure } from "@ovr/contracts/overlay/figures";
import type { NormalizedPoint } from "@ovr/contracts/overlay/schema";

function listFigurePoints(figure: Figure): readonly NormalizedPoint[] {
  if ("points" in figure) {
    return figure.points;
  }

  if ("center" in figure) {
    return [figure.center];
  }

  if ("from" in figure) {
    return [figure.from, figure.to];
  }

  return [figure.at];
}

function shiftPoint(point: NormalizedPoint, shift: NormalizedPoint): NormalizedPoint {
  return { x: point.x + shift.x, y: point.y + shift.y };
}

function shiftFigure(figure: Figure, shift: NormalizedPoint): Figure {
  if ("points" in figure) {
    return { ...figure, points: figure.points.map((point) => shiftPoint(point, shift)) };
  }

  if ("center" in figure) {
    return { ...figure, center: shiftPoint(figure.center, shift) };
  }

  if ("from" in figure) {
    return { ...figure, from: shiftPoint(figure.from, shift), to: shiftPoint(figure.to, shift) };
  }

  return { ...figure, at: shiftPoint(figure.at, shift) };
}

export function computeFiguresCenter(figures: readonly Figure[]): NormalizedPoint | null {
  const points = figures.flatMap(listFigurePoints);

  if (points.length === 0) {
    return null;
  }

  const horizontal = points.map((point) => point.x);
  const vertical = points.map((point) => point.y);

  return {
    x: (Math.min(...horizontal) + Math.max(...horizontal)) / 2,
    y: (Math.min(...vertical) + Math.max(...vertical)) / 2,
  };
}

export function moveFiguresTo(
  figures: readonly Figure[],
  center: NormalizedPoint,
): readonly Figure[] {
  const currentCenter = computeFiguresCenter(figures);

  if (currentCenter === null) {
    return figures;
  }

  const shift = { x: center.x - currentCenter.x, y: center.y - currentCenter.y };

  return figures.map((figure) => shiftFigure(figure, shift));
}
