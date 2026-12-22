import { z } from "zod";

import {
  MAXIMUM_DIAGRAM_LINK_COUNT,
  MAXIMUM_DIAGRAM_NODE_COUNT,
  MAXIMUM_DIAGRAM_TITLE_LENGTH,
  MAXIMUM_LINK_LABEL_LENGTH,
  MAXIMUM_NODE_DETAIL_LENGTH,
  MAXIMUM_NODE_LABEL_LENGTH,
  MINIMUM_DIAGRAM_NODE_COUNT,
} from "@ovr/contracts/diagram/limits";
import { createTruncatedTextSchema } from "@ovr/contracts/overlay/bounds";
import { SketchPlacementSchema } from "@ovr/contracts/sketch/schema";
import type { SketchPlacement } from "@ovr/contracts/sketch/schema";

export type DiagramNode = {
  id: string;
  label: string;
  detail?: string | undefined;
};

export type DiagramLink = {
  from: string;
  to: string;
  label?: string | undefined;
};

export type Diagram = {
  title?: string | undefined;
  placement?: SketchPlacement | undefined;
  nodes: readonly DiagramNode[];
  links: readonly DiagramLink[];
};

const nameSchema = z
  .union([z.string(), z.number().transform(String)])
  .pipe(z.string().trim().min(1));

const optionalNameSchema = nameSchema.optional().catch(undefined);

const RequestedNodeSchema = z.union([
  nameSchema.transform((name) => ({ id: undefined, label: name, detail: undefined })),
  z.object({
    id: optionalNameSchema,
    label: optionalNameSchema,
    detail: createTruncatedTextSchema(MAXIMUM_NODE_DETAIL_LENGTH).optional().catch(undefined),
  }),
]);

const RequestedLinkSchema = z.object({
  from: nameSchema,
  to: nameSchema,
  label: createTruncatedTextSchema(MAXIMUM_LINK_LABEL_LENGTH).optional().catch(undefined),
});

const RawDiagramArgumentsSchema = z.object({
  title: createTruncatedTextSchema(MAXIMUM_DIAGRAM_TITLE_LENGTH).optional().catch(undefined),
  placement: SketchPlacementSchema.optional().catch(undefined),
  nodes: z.array(RequestedNodeSchema.nullable().catch(null)).catch([]),
  links: z.array(RequestedLinkSchema.nullable().catch(null)).catch([]),
});

type RequestedNode = z.infer<typeof RequestedNodeSchema>;

type RequestedLink = z.infer<typeof RequestedLinkSchema>;

type NamedNode = {
  id: string;
  label: string;
  detail: string | undefined;
  keys: readonly string[];
};

type ResolvedLinks = {
  links: DiagramLink[];
  droppedLinks: string[];
};

export const DiagramArgumentsSchema = RawDiagramArgumentsSchema.transform(buildDiagram).refine(
  ({ diagram }) => diagram.nodes.length >= MINIMUM_DIAGRAM_NODE_COUNT,
  "Send at least two boxes, each with a label",
);

export type DiagramArguments = z.infer<typeof DiagramArgumentsSchema>;

function buildDiagram({
  title,
  placement,
  nodes,
  links,
}: z.infer<typeof RawDiagramArgumentsSchema>) {
  const named = nameNodes(nodes.filter((node) => node !== null));
  const kept = named.slice(0, MAXIMUM_DIAGRAM_NODE_COUNT);
  const resolved = resolveLinks(
    links.filter((link) => link !== null),
    kept,
  );
  const diagram: Diagram = {
    title,
    placement,
    nodes: kept.map(({ id, label, detail }) => ({
      id,
      label: label.slice(0, MAXIMUM_NODE_LABEL_LENGTH).trim(),
      detail,
    })),
    links: resolved.links,
  };

  return {
    diagram,
    droppedNodes: named.slice(MAXIMUM_DIAGRAM_NODE_COUNT).map((node) => node.label),
    droppedLinks: resolved.droppedLinks,
  };
}

function toKey(name: string): string {
  return name.trim().toLowerCase();
}

function nameNodes(nodes: readonly RequestedNode[]): NamedNode[] {
  const takenIds = new Set<string>();

  return nodes.flatMap((node) => {
    const label = node.label ?? node.id;
    const id = node.id ?? node.label;

    if (label === undefined || id === undefined || takenIds.has(toKey(id))) {
      return [];
    }

    takenIds.add(toKey(id));

    return [{ id, label, detail: node.detail, keys: [toKey(id), toKey(label)] }];
  });
}

function findNodeId(name: string, nodes: readonly NamedNode[]): string | undefined {
  const key = toKey(name);
  const byId = nodes.find((node) => toKey(node.id) === key);

  return (byId ?? nodes.find((node) => node.keys.includes(key)))?.id;
}

function resolveLinks(
  requested: readonly RequestedLink[],
  nodes: readonly NamedNode[],
): ResolvedLinks {
  const resolved: ResolvedLinks = { links: [], droppedLinks: [] };

  for (const link of requested) {
    const from = findNodeId(link.from, nodes);
    const to = findNodeId(link.to, nodes);
    const isRepeated = resolved.links.some((kept) => kept.from === from && kept.to === to);
    const isUsable = from !== undefined && to !== undefined && from !== to && !isRepeated;

    if (isUsable && resolved.links.length < MAXIMUM_DIAGRAM_LINK_COUNT) {
      resolved.links.push({ from, to, label: link.label });
    } else {
      resolved.droppedLinks.push(`${link.from} to ${link.to}`);
    }
  }

  return resolved;
}
