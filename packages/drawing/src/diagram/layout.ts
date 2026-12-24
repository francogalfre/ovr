import type { Diagram } from "@ovr/contracts/diagram/schema";

import { composeDiagram } from "@ovr/drawing/diagram/compose";
import { layerDiagram } from "@ovr/drawing/diagram/layers";
import {
  DETAIL_SIZE_STEP_IN_PIXELS,
  LABEL_SIZES_IN_PIXELS,
  MAXIMUM_BAND_COUNT,
  MINIMUM_TEXT_SIZE_IN_PIXELS,
  WRAP_WIDTH_FACTORS,
} from "@ovr/drawing/diagram/limits";
import type {
  DiagramCandidate,
  DiagramFlow,
  DiagramLayout,
  DiagramLayoutRequest,
} from "@ovr/drawing/diagram/schema";

const SMALLEST_CANDIDATE: DiagramCandidate = {
  flow: "vertical",
  bandCount: MAXIMUM_BAND_COUNT,
  hasDetails: false,
  labelSizeInPixels: MINIMUM_TEXT_SIZE_IN_PIXELS,
  detailSizeInPixels: MINIMUM_TEXT_SIZE_IN_PIXELS,
  wrapWidthInPixels: MINIMUM_TEXT_SIZE_IN_PIXELS * 6,
};

function listStyles(flows: readonly DiagramFlow[], hasDetails: boolean): DiagramCandidate[] {
  const bandCounts = Array.from({ length: MAXIMUM_BAND_COUNT }, (_, index) => index + 1);

  return bandCounts.flatMap((bandCount) =>
    LABEL_SIZES_IN_PIXELS.flatMap((labelSizeInPixels) =>
      WRAP_WIDTH_FACTORS.flatMap((factor) =>
        flows.map((flow) => ({
          flow,
          bandCount,
          hasDetails,
          labelSizeInPixels,
          detailSizeInPixels: Math.max(
            MINIMUM_TEXT_SIZE_IN_PIXELS,
            labelSizeInPixels - DETAIL_SIZE_STEP_IN_PIXELS,
          ),
          wrapWidthInPixels: labelSizeInPixels * factor,
        })),
      ),
    ),
  );
}

export function layoutDiagram(diagram: Diagram, request: DiagramLayoutRequest): DiagramLayout {
  const layering = layerDiagram(diagram);
  const isWide = request.area.width >= request.area.height;
  const flows: readonly DiagramFlow[] = isWide
    ? ["horizontal", "vertical"]
    : ["vertical", "horizontal"];
  const candidates = [...listStyles(flows, true), ...listStyles(flows, false)];
  const compose = (candidate: DiagramCandidate): DiagramLayout =>
    composeDiagram({ ...request, diagram, layering, candidate });
  let fallback: DiagramLayout | null = null;

  for (const candidate of candidates) {
    const layout = compose(candidate);

    if (layout.isFitting && layout.isClean) {
      return layout;
    }

    if (layout.isFitting) {
      fallback ??= layout;
    }
  }

  return fallback ?? compose(SMALLEST_CANDIDATE);
}
