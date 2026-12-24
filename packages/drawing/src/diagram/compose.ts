import type { PixelSize } from "@ovr/contracts/overlay/schema";

import { arrangeDiagram } from "@ovr/drawing/diagram/arrange";
import { isBoxInside } from "@ovr/drawing/diagram/border";
import { placeCaption } from "@ovr/drawing/diagram/caption";
import { selectDetailFont, selectLabelFont } from "@ovr/drawing/diagram/font";
import {
  CAPTION_PADDING_IN_PIXELS,
  LINE_HEIGHT_RATIO,
  TITLE_GAP_IN_PIXELS,
} from "@ovr/drawing/diagram/limits";
import { measureNode } from "@ovr/drawing/diagram/measure";
import { buildArrowhead, routeLink, sampleCurve } from "@ovr/drawing/diagram/route";
import type {
  Arrangement,
  Caption,
  ComposeRequest,
  DiagramLayout,
  LayeredLink,
  LinkSet,
  PlacedLink,
  PlacedNode,
} from "@ovr/drawing/diagram/schema";
import type { PixelBox } from "@ovr/drawing/overlay/schema";

function sizeCaption(text: string, request: ComposeRequest): PixelSize {
  const size = request.candidate.detailSizeInPixels;

  return {
    width: request.measure(text, selectDetailFont(size)) + 2 * CAPTION_PADDING_IN_PIXELS,
    height: size * LINE_HEIGHT_RATIO + CAPTION_PADDING_IN_PIXELS / 2,
  };
}

function placeTitle(request: ComposeRequest, top: number): Caption | null {
  const text = request.diagram.title;

  if (text === undefined) {
    return null;
  }

  const size = request.candidate.labelSizeInPixels;
  const width = request.measure(text, selectLabelFont(size)) + 2 * CAPTION_PADDING_IN_PIXELS * 2;
  const height = size * LINE_HEIGHT_RATIO + CAPTION_PADDING_IN_PIXELS;
  const x = request.area.x + (request.area.width - width) / 2;

  return { text, box: { x, y: top, width, height } };
}

function measureTitleBand(request: ComposeRequest): number {
  const title = placeTitle(request, 0);

  return title === null ? 0 : title.box.height + TITLE_GAP_IN_PIXELS;
}

function centerNodes(arrangement: Arrangement, body: PixelBox): PlacedNode[] {
  const x = body.x + (body.width - arrangement.size.width) / 2;
  const y = body.y + (body.height - arrangement.size.height) / 2;

  return arrangement.nodes.map((node) => ({
    ...node,
    box: { ...node.box, x: node.box.x + x, y: node.box.y + y },
  }));
}

function placeLink(
  link: LayeredLink,
  nodes: readonly PlacedNode[],
  placed: LinkSet,
  request: ComposeRequest,
  body: PixelBox,
): void {
  const from = nodes.find((node) => node.id === link.from);
  const to = nodes.find((node) => node.id === link.to);

  if (from === undefined || to === undefined) {
    return;
  }

  const others = nodes.filter((node) => node !== from && node !== to).map((node) => node.box);
  const route = routeLink({ link, from: from.box, to: to.box, others, area: body });
  const captions = placed.links.flatMap((other) => other.caption?.box ?? []);
  const caption =
    link.label === undefined
      ? null
      : placeCaption({
          text: link.label,
          size: sizeCaption(link.label, request),
          curve: route.curve,
          blocked: [...nodes.map((node) => node.box), ...captions],
          area: body,
        });

  placed.isClean &&= route.isClean && (link.label === undefined || caption !== null);
  placed.links.push({ ...buildArrowhead(route.curve), caption });
}

function findTop(nodes: readonly PlacedNode[], links: readonly PlacedLink[]): number {
  const linkTops = links.flatMap((link) => [
    sampleCurve(link, 0.5).y,
    link.caption?.box.y ?? Number.POSITIVE_INFINITY,
  ]);

  return Math.min(...nodes.map((node) => node.box.y), ...linkTops);
}

export function composeDiagram(request: ComposeRequest): DiagramLayout {
  const { area, candidate, diagram, layering, measure } = request;
  const contents = new Map(
    diagram.nodes.map((node) => [node.id, measureNode(node, candidate, measure)]),
  );
  const arrangement = arrangeDiagram({ layering, contents, candidate, measure });
  const titleBand = measureTitleBand(request);
  const body = { ...area, y: area.y + titleBand, height: area.height - titleBand };
  const nodes = centerNodes(arrangement, body);
  const placed: LinkSet = { links: [], isClean: true };

  for (const link of layering.links) {
    placeLink(link, nodes, placed, request, body);
  }

  const top = findTop(nodes, placed.links) - titleBand;
  const title = placeTitle(request, Math.max(area.y, top));
  const isFitting = nodes.every((node) => isBoxInside(node.box, body));

  return {
    style: candidate,
    title,
    nodes,
    links: placed.links,
    isFitting,
    isClean: placed.isClean,
  };
}
