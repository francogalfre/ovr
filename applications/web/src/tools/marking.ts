import type { OverlayToolModule } from "@/tools/schema";

export function loadOverlayTool(): Promise<OverlayToolModule> {
  return import("@ovr/drawing/overlay/tool");
}
