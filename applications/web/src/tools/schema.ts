import type { PixelSize } from "@ovr/contracts/overlay/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { SketchAnswer, SketchPlacement, SketchStroke } from "@ovr/contracts/sketch/schema";

import type { OverlayToolDependencies } from "@/overlay/schema";

export type SketchLookupRequest = {
  provider: Provider;
  apiKey: string;
  subject: string;
};

export type SketchLookup = (request: SketchLookupRequest) => Promise<SketchAnswer>;

export type ToolDependencies = OverlayToolDependencies & {
  findSketch: SketchLookup;
  readFrameSize: () => PixelSize;
  isMirrored: boolean;
};

export type SketchPlacementRequest = {
  strokes: readonly SketchStroke[];
  placement: SketchPlacement;
  frameSize: PixelSize;
  isMirrored: boolean;
};
