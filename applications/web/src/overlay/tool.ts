import type { LiveToolCall, LiveToolDefinition } from "@/live/contract";
import {
  MAXIMUM_OVERLAY_ITEM_COUNT,
  MINIMUM_OVERLAY_ITEM_COUNT,
  OVERLAY_CAPTURE_WIDTH_IN_PIXELS,
} from "@/overlay/limits";
import { OverlayArgumentsSchema } from "@/overlay/schema";
import type {
  ArrowDrawing,
  ArrowOverlayItem,
  BoxDrawing,
  BoxOverlayItem,
  Drawing,
  LabelDrawing,
  LabelOverlayItem,
  NormalizedBox,
  NormalizedPoint,
  OverlayCapture,
  OverlayDrawingBatch,
  OverlayItem,
  OverlayOutput,
  OverlayPointLookup,
  OverlayToolDependencies,
  RingDrawing,
  RingOverlayItem,
} from "@/overlay/schema";
import { MAXIMUM_LABEL_COUNT } from "@/point/limits";
import { findPoints } from "@/point/point";
import type { Box, Coordinates, PointFetcher, PointFound } from "@/point/schema";

export const OVERLAY_TOOL_DEFINITION: LiveToolDefinition = {
  name: "overlay",
  description:
    "Draw marks on the camera image. Use short visual targets such as 'the short screw' or 'the left panel'. Say in a few words what each mark draws.",
  parameters: {
    type: "object",
    properties: {
      items: {
        type: "array",
        minItems: MINIMUM_OVERLAY_ITEM_COUNT,
        maxItems: MAXIMUM_OVERLAY_ITEM_COUNT,
        items: {
          type: "object",
          properties: {
            kind: {
              type: "string",
              enum: ["ring", "arrow", "box", "label"],
              description: "ring circles, arrow points, box frames, label writes text",
            },
            target: {
              type: "string",
              description: "Short visual target, such as 'the short screw'",
            },
            to: {
              type: "string",
              description: "Short visual target the arrow points to",
            },
            text: {
              type: "string",
              description: "Short text for a label",
            },
            style: {
              type: "string",
              enum: ["normal", "error"],
              description: "Use error to mark a problem",
            },
          },
          required: ["kind", "target"],
        },
      },
    },
    required: ["items"],
  },
};

export function createOverlayPointLookup(fetch: PointFetcher): OverlayPointLookup {
  return (request) => findPoints({ ...request, fetch });
}

export async function handleOverlayToolCall(
  toolCall: LiveToolCall,
  dependencies: OverlayToolDependencies,
): Promise<OverlayOutput> {
  const overlayArguments = OverlayArgumentsSchema.parse(toolCall.arguments);
  const targets = collectTargets(overlayArguments.items);

  const image = await captureImageBase64(dependencies.capture);
  const points = await findOverlayPoints(targets, image, dependencies);
  const batch = buildDrawings(toolCall.callId, overlayArguments.items, points);

  for (const drawing of batch.drawings) {
    dependencies.drawingStore.addDrawing(drawing);
  }

  return {
    drawn: batch.drawings.map((drawing) => drawing.id),
    missing: batch.missing,
  };
}

async function captureImageBase64(capture: OverlayCapture): Promise<string> {
  const image = await capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
  const bytes = new Uint8Array(await image.arrayBuffer());
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

function collectTargets(items: readonly OverlayItem[]): string[] {
  const targets = new Map<string, string>();

  for (const item of items) {
    addTarget(targets, item.target);

    if (item.kind === "arrow") {
      addTarget(targets, item.to);
    }
  }

  return [...targets.values()];
}

function addTarget(targets: Map<string, string>, target: string): void {
  const normalizedTarget = normalizeTarget(target);

  if (!targets.has(normalizedTarget)) {
    targets.set(normalizedTarget, target);
  }
}

function normalizeTarget(target: string): string {
  return target.trim().toLowerCase();
}

async function findOverlayPoints(
  targets: readonly string[],
  image: string,
  dependencies: OverlayToolDependencies,
): Promise<Map<string, PointFound>> {
  const responses = await Promise.all(
    chunkTargets(targets).map((labels) =>
      dependencies.findPoints({ apiKey: dependencies.apiKey, image, labels }),
    ),
  );
  const points = new Map<string, PointFound>();

  for (const response of responses) {
    for (const pointFound of response.found) {
      points.set(normalizeTarget(pointFound.label), pointFound);
    }
  }

  return points;
}

function chunkTargets(targets: readonly string[]): string[][] {
  const chunks: string[][] = [];

  for (let start = 0; start < targets.length; start += MAXIMUM_LABEL_COUNT) {
    chunks.push(targets.slice(start, start + MAXIMUM_LABEL_COUNT));
  }

  return chunks;
}

function buildDrawings(
  toolCallId: string,
  items: readonly OverlayItem[],
  points: ReadonlyMap<string, PointFound>,
): OverlayDrawingBatch {
  const drawings = items.flatMap((item, index) => {
    const drawing = buildDrawing(toolCallId, item, index, points);

    return drawing === null ? [] : [drawing];
  });

  return { drawings, missing: missingTargets(items, points) };
}

function missingTargets(
  items: readonly OverlayItem[],
  points: ReadonlyMap<string, PointFound>,
): string[] {
  const missing = new Map<string, string>();

  for (const item of items) {
    const targets = item.kind === "arrow" ? [item.target, item.to] : [item.target];

    for (const target of targets) {
      const found = findPoint(points, target);

      if (found === null || (item.kind === "box" && found.box === undefined)) {
        addTarget(missing, target);
      }
    }
  }

  return [...missing.values()];
}

function buildDrawing(
  toolCallId: string,
  item: OverlayItem,
  index: number,
  points: ReadonlyMap<string, PointFound>,
): Drawing | null {
  const id = `${toolCallId}-${item.kind}-${index + 1}`;

  switch (item.kind) {
    case "ring": {
      const found = findPoint(points, item.target);

      return found === null ? null : buildRingDrawing(id, item, found);
    }
    case "arrow": {
      const from = findPoint(points, item.target);
      const to = findPoint(points, item.to);

      return from === null || to === null ? null : buildArrowDrawing(id, item, from, to);
    }
    case "box": {
      const found = findPoint(points, item.target);

      return found?.box === undefined ? null : buildBoxDrawing(id, item, found.box);
    }
    case "label": {
      const found = findPoint(points, item.target);

      return found === null ? null : buildLabelDrawing(id, item, found);
    }
  }
}

function findPoint(points: ReadonlyMap<string, PointFound>, target: string): PointFound | null {
  return points.get(normalizeTarget(target)) ?? null;
}

function buildRingDrawing(id: string, item: RingOverlayItem, found: PointFound): RingDrawing {
  return {
    id,
    kind: "ring",
    style: item.style,
    target: item.target,
    center: normalizedPoint(found.point),
  };
}

function buildArrowDrawing(
  id: string,
  item: ArrowOverlayItem,
  from: PointFound,
  to: PointFound,
): ArrowDrawing {
  return {
    id,
    kind: "arrow",
    style: item.style,
    target: item.target,
    toTarget: item.to,
    from: normalizedPoint(from.point),
    to: normalizedPoint(to.point),
  };
}

function buildBoxDrawing(id: string, item: BoxOverlayItem, box: Box): BoxDrawing {
  return {
    id,
    kind: "box",
    style: item.style,
    target: item.target,
    box: normalizedBox(box),
  };
}

function buildLabelDrawing(id: string, item: LabelOverlayItem, found: PointFound): LabelDrawing {
  return {
    id,
    kind: "label",
    style: item.style,
    target: item.target,
    point: normalizedPoint(found.point),
    text: item.text,
  };
}

function normalizedPoint([y, x]: Coordinates): NormalizedPoint {
  return { x, y };
}

function normalizedBox([top, left, bottom, right]: Box): NormalizedBox {
  return { x: left, y: top, width: right - left, height: bottom - top };
}
