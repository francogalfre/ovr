import type { Diagram } from "@ovr/contracts/diagram/schema";

import { layoutDiagram } from "@ovr/drawing/diagram/layout";
import type { DiagramLayout, DiagramScreenRequest } from "@ovr/drawing/diagram/schema";
import { computeFreeArea, selectPlacementRegion } from "@ovr/drawing/screen/region";

export function layoutDiagramOnScreen(
  diagram: Diagram,
  { screenSize, measure }: DiagramScreenRequest,
): DiagramLayout {
  const wholeArea = computeFreeArea(screenSize);
  const placement = diagram.placement ?? "center";

  if (placement === "center") {
    return layoutDiagram(diagram, { area: wholeArea, measure });
  }

  const sideArea = selectPlacementRegion(placement, wholeArea);
  const sideLayout = layoutDiagram(diagram, { area: sideArea, measure });
  const hasLostDetails =
    !sideLayout.style.hasDetails && diagram.nodes.some((node) => node.detail !== undefined);

  if (sideLayout.isFitting && !hasLostDetails) {
    return sideLayout;
  }

  return layoutDiagram(diagram, { area: wholeArea, measure });
}
