import type { OverlayToolModule } from "@ovr/copilot/tools/schema";

export function loadOverlayTool(): Promise<OverlayToolModule> {
  return import("@ovr/drawing/overlay/tool");
}
