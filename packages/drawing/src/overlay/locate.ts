import type { Span } from "@ovr/observability/schema";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { PointFound } from "@ovr/contracts/point/schema";

import { encodeImage } from "@ovr/drawing/overlay/encode";
import type {
  LocatedTargets,
  OverlayLookupRequest,
  OverlayCapture,
  OverlayCaptureResult,
  OverlayToolDependencies,
} from "@ovr/drawing/overlay/schema";
import { chunkTargets, normalizeTarget } from "@ovr/drawing/overlay/targets";

export async function locateTargets(
  lookup: OverlayLookupRequest,
  dependencies: OverlayToolDependencies,
  parentSpan: Span,
): Promise<LocatedTargets> {
  if (lookup.targets.length === 0) {
    return { points: new Map(), reference: null };
  }

  const reference = dependencies.captureReference?.() ?? null;
  const image = await captureImage(dependencies.capture, parentSpan);
  const points = await findOverlayPoints(lookup, image.base64, dependencies, parentSpan);

  return { points, reference };
}

async function captureImage(
  capture: OverlayCapture,
  parentSpan: Span,
): Promise<OverlayCaptureResult> {
  const span = parentSpan.span("overlay.capture", {
    widthInPixels: OVERLAY_CAPTURE_WIDTH_IN_PIXELS,
  });

  try {
    const image = await capture(OVERLAY_CAPTURE_WIDTH_IN_PIXELS);
    const result = await encodeImage(image);

    span.end({ mimeType: image.type, sizeInBytes: result.sizeInBytes });

    return result;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not capture the camera frame"));
    throw error;
  }
}

async function findOverlayPoints(
  lookup: OverlayLookupRequest,
  image: string,
  dependencies: OverlayToolDependencies,
  parentSpan: Span,
): Promise<Map<string, PointFound>> {
  const { targets, outlineTargets } = lookup;
  const span = parentSpan.span("overlay.points", { targetCount: targets.length });

  const parentSpanReference = span.spanId === null ? {} : { parentSpanId: span.spanId };

  parentSpan.diagnostic("overlay.points.labels", { labels: targets });

  try {
    const responses = await Promise.all(
      chunkTargets(targets).map((labels) =>
        dependencies.findPoints({
          provider: dependencies.provider,
          apiKey: dependencies.apiKey,
          image,
          labels,
          ...selectOutlineLabels(labels, outlineTargets),
          ...parentSpanReference,
        }),
      ),
    );
    const points = new Map<string, PointFound>();

    for (const response of responses) {
      for (const pointFound of response.found) {
        points.set(normalizeTarget(pointFound.label), pointFound);
      }
    }

    span.end({ foundCount: points.size });

    return points;
  } catch (error) {
    span.fail(error instanceof Error ? error : new Error("Could not find points for the overlay"));
    throw error;
  }
}

function selectOutlineLabels(
  labels: readonly string[],
  outlineTargets: ReadonlySet<string>,
): { outlineLabels?: string[] } {
  const outlineLabels = labels.filter((label) => outlineTargets.has(normalizeTarget(label)));

  return outlineLabels.length === 0 ? {} : { outlineLabels };
}
