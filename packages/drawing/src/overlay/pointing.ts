import type { ArrowDrawing, DrawingEntry, LabelDrawing } from "@ovr/contracts/overlay/drawing";

import { measureLabelBox, placeLabelAboveMark } from "@ovr/drawing/overlay/kinds/label";
import { projectPoint } from "@ovr/drawing/overlay/project";
import type { ArrowAim, Pointing } from "@ovr/drawing/overlay/schema";
import { normalizeTarget } from "@ovr/drawing/overlay/targets";

export function createPointing(
  entries: readonly DrawingEntry[],
  aimsById: Map<string, ArrowAim>,
): Pointing {
  const labels = entries
    .map((entry) => entry.drawing)
    .filter((drawing): drawing is LabelDrawing => drawing.kind === "label");

  return {
    aimsById,
    findLabel: (arrow: ArrowDrawing, context) => {
      const target = normalizeTarget(arrow.target);
      const label = labels.find((candidate) => normalizeTarget(candidate.target) === target);

      if (label === undefined) {
        return null;
      }

      const point = projectPoint(label.point, context.projection);

      return measureLabelBox(placeLabelAboveMark(point), label.text, context);
    },
  };
}

export function forgetAims(
  entries: readonly DrawingEntry[],
  aimsById: Map<string, ArrowAim>,
): void {
  const ids = new Set(entries.map((entry) => entry.drawing.id));

  for (const id of aimsById.keys()) {
    if (!ids.has(id)) {
      aimsById.delete(id);
    }
  }
}
