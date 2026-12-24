// Places layers along the flow axis, folding them into bands when one line is too long.
import type { PixelSize } from "@ovr/contracts/overlay/schema";

import {
  BAND_GAP_IN_PIXELS,
  CAPTION_PADDING_IN_PIXELS,
  LINE_HEIGHT_RATIO,
  MINIMUM_HORIZONTAL_GAP_IN_PIXELS,
  MINIMUM_VERTICAL_GAP_IN_PIXELS,
  SIBLING_GAP_IN_PIXELS,
} from "@ovr/drawing/diagram/limits";
import { selectDetailFont } from "@ovr/drawing/diagram/font";
import type {
  ArrangeRequest,
  Arrangement,
  Band,
  DiagramCandidate,
  LayeredLink,
  NodeContent,
  PlacedNode,
  Span,
} from "@ovr/drawing/diagram/schema";

function toSpan(size: PixelSize, candidate: DiagramCandidate): Span {
  return candidate.flow === "horizontal"
    ? { along: size.width, across: size.height }
    : { along: size.height, across: size.width };
}

function measureCaptionSpan(link: LayeredLink, request: ArrangeRequest): number {
  const { candidate, measure } = request;

  if (link.label === undefined) {
    return 0;
  }

  if (candidate.flow === "vertical") {
    return candidate.detailSizeInPixels * LINE_HEIGHT_RATIO + 2 * CAPTION_PADDING_IN_PIXELS;
  }

  const width = measure(link.label, selectDetailFont(candidate.detailSizeInPixels));

  return width + 4 * CAPTION_PADDING_IN_PIXELS;
}

function measureGap(
  first: readonly NodeContent[],
  second: readonly NodeContent[],
  request: ArrangeRequest,
): number {
  const minimum =
    request.candidate.flow === "horizontal"
      ? MINIMUM_HORIZONTAL_GAP_IN_PIXELS
      : MINIMUM_VERTICAL_GAP_IN_PIXELS;
  const isBetween = (link: LayeredLink): boolean =>
    first.some((node) => node.id === link.from) && second.some((node) => node.id === link.to);
  const spans = request.layering.links
    .filter(isBetween)
    .map((link) => measureCaptionSpan(link, request));

  return Math.max(minimum, ...spans);
}

function sumAcross(layer: readonly NodeContent[], candidate: DiagramCandidate): number {
  const total = layer.reduce((sum, node) => sum + toSpan(node.size, candidate).across, 0);

  return total + SIBLING_GAP_IN_PIXELS * (layer.length - 1);
}

function measureDepth(layer: readonly NodeContent[], candidate: DiagramCandidate): number {
  return Math.max(...layer.map((node) => toSpan(node.size, candidate).along));
}

function buildBand(layers: NodeContent[][], request: ArrangeRequest): Band {
  const gaps = layers
    .slice(1)
    .map((layer, index) => measureGap(layers[index] ?? [], layer, request));
  const depths = layers.map((layer) => measureDepth(layer, request.candidate));
  const along = [...depths, ...gaps].reduce((sum, length) => sum + length, 0);
  const across = Math.max(...layers.map((layer) => sumAcross(layer, request.candidate)));

  return { layers, gaps, along, across };
}

function splitBands(request: ArrangeRequest): Band[] {
  const layers = request.layering.layers.map((layer) =>
    layer.flatMap((id) => request.contents.get(id) ?? []),
  );
  const perBand = Math.ceil(layers.length / request.candidate.bandCount);

  return Array.from({ length: Math.ceil(layers.length / perBand) }, (_, index) =>
    buildBand(layers.slice(index * perBand, (index + 1) * perBand), request),
  );
}

function placeNode(node: NodeContent, origin: Span, candidate: DiagramCandidate): PlacedNode {
  const isHorizontal = candidate.flow === "horizontal";
  const x = isHorizontal ? origin.along : origin.across;
  const y = isHorizontal ? origin.across : origin.along;

  return { ...node, order: 0, box: { x, y, ...node.size } };
}

function placeLayer(
  layer: readonly NodeContent[],
  origin: Span,
  depth: number,
  candidate: DiagramCandidate,
): PlacedNode[] {
  let across = origin.across;

  return layer.map((node) => {
    const span = toSpan(node.size, candidate);
    const along = origin.along + (depth - span.along) / 2;
    const placed = placeNode(node, { along, across }, candidate);

    across += span.across + SIBLING_GAP_IN_PIXELS;

    return placed;
  });
}

function placeBand(band: Band, origin: Span, candidate: DiagramCandidate): PlacedNode[] {
  let along = origin.along;

  return band.layers.flatMap((layer, index) => {
    const depth = measureDepth(layer, candidate);
    const across = origin.across + (band.across - sumAcross(layer, candidate)) / 2;
    const placed = placeLayer(layer, { along, across }, depth, candidate);

    along += depth + (band.gaps[index] ?? 0);

    return placed;
  });
}

export function arrangeDiagram(request: ArrangeRequest): Arrangement {
  const bands = splitBands(request);
  const along = Math.max(...bands.map((band) => band.along));
  let across = 0;
  const nodes = bands.flatMap((band) => {
    const placed = placeBand(band, { along: (along - band.along) / 2, across }, request.candidate);

    across += band.across + BAND_GAP_IN_PIXELS;

    return placed;
  });
  const total = { along, across: across - BAND_GAP_IN_PIXELS };
  const size =
    request.candidate.flow === "horizontal"
      ? { width: total.along, height: total.across }
      : { width: total.across, height: total.along };

  for (const [order, node] of nodes.entries()) {
    node.order = order;
  }

  return { nodes, size };
}
