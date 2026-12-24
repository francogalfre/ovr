import type { Diagram, DiagramLink } from "@ovr/contracts/diagram/schema";

import type { LayeredLink, Layering, Walk } from "@ovr/drawing/diagram/schema";

function visitNode(walk: Walk, id: string): void {
  if (walk.visited.has(id)) {
    return;
  }

  walk.visited.add(id);
  walk.active.add(id);

  for (const link of walk.links.filter((candidate) => candidate.from === id)) {
    if (walk.active.has(link.to)) {
      walk.backLinks.add(link);
    } else {
      visitNode(walk, link.to);
    }
  }

  walk.active.delete(id);
}

function findBackLinks(diagram: Diagram): ReadonlySet<DiagramLink> {
  const targets = new Set(diagram.links.map((link) => link.to));
  const ids = diagram.nodes.map((node) => node.id);
  const walk: Walk = {
    links: diagram.links,
    visited: new Set(),
    active: new Set(),
    backLinks: new Set(),
  };

  for (const id of [...ids.filter((root) => !targets.has(root)), ...ids]) {
    visitNode(walk, id);
  }

  return walk.backLinks;
}

function measureDepths(diagram: Diagram, links: readonly LayeredLink[]): Map<string, number> {
  const depths = new Map(diagram.nodes.map((node) => [node.id, 0]));
  const forward = links.filter((link) => !link.isBack);

  for (let pass = 1; pass < diagram.nodes.length; pass += 1) {
    for (const link of forward) {
      const next = (depths.get(link.from) ?? 0) + 1;

      depths.set(link.to, Math.max(depths.get(link.to) ?? 0, next));
    }
  }

  return depths;
}

function measureBarycenter(
  id: string,
  links: readonly LayeredLink[],
  positions: ReadonlyMap<string, number>,
): number {
  const sources = links.flatMap((link) => {
    const position = link.to === id && !link.isBack ? positions.get(link.from) : undefined;

    return position === undefined ? [] : [position];
  });

  return sources.reduce((sum, position) => sum + position, 0) / Math.max(sources.length, 1);
}

function orderLayers(
  layers: readonly (readonly string[])[],
  links: readonly LayeredLink[],
): string[][] {
  const positions = new Map<string, number>();

  return layers.map((layer) => {
    const ordered = layer.toSorted(
      (first, second) =>
        measureBarycenter(first, links, positions) - measureBarycenter(second, links, positions),
    );

    for (const [index, id] of ordered.entries()) {
      positions.set(id, index - (ordered.length - 1) / 2);
    }

    return ordered;
  });
}

export function layerDiagram(diagram: Diagram): Layering {
  const backLinks = findBackLinks(diagram);
  const links = diagram.links.map((link) => ({ ...link, isBack: backLinks.has(link) }));
  const depths = measureDepths(diagram, links);
  const layerCount = Math.max(...depths.values()) + 1;
  const layers = Array.from({ length: layerCount }, (_, depth) =>
    diagram.nodes.map((node) => node.id).filter((id) => depths.get(id) === depth),
  );

  return { layers: orderLayers(layers, links), links };
}
