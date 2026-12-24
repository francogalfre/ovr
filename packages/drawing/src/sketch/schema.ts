import type { Provider } from "@ovr/contracts/provider/schema";
import type { RequestedDrawing, SketchAnswer } from "@ovr/contracts/sketch/schema";

export type SketchLookupRequest = {
  provider: Provider;
  apiKey: string;
  drawings: readonly RequestedDrawing[];
};

export type SketchLookup = (request: SketchLookupRequest) => Promise<SketchAnswer>;

export type SketchFailureReason = {
  reason: string;
  advice: string;
};
