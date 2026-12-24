import type { SketchLookup, SketchLookupRequest } from "@ovr/drawing/sketch/schema";
import { requestSketch } from "@ovr/live/sketch/sketch";
import type { SketchAnswer } from "@ovr/contracts/sketch/schema";
import { findPicture } from "@ovr/drawing/library/find";
import type { SketchLookupPorts } from "@ovr/copilot/tools/schema";

export function createSketchLookup(ports: SketchLookupPorts): SketchLookup {
  return async (request) => {
    const library = await ports.loadLibrary();
    const ready = request.drawings.map((drawing) => findPicture(drawing, library));
    const unknownDrawings = request.drawings.filter((_, index) => ready[index]?.length === 0);

    if (unknownDrawings.length === 0) {
      return { drawings: ready };
    }

    const hasReadyDrawings = unknownDrawings.length < request.drawings.length;
    const answer = await requestUnknownDrawings(ports, {
      ...request,
      drawings: unknownDrawings,
    }).catch((error: Error) => {
      if (!hasReadyDrawings) {
        throw error;
      }

      ports.logger.warn("sketch.partial", { reason: error.message });

      return { drawings: [] };
    });
    const answered = [...answer.drawings];

    return {
      drawings: ready.map((strokes) => (strokes.length > 0 ? strokes : (answered.shift() ?? []))),
    };
  };
}

function requestUnknownDrawings(
  ports: SketchLookupPorts,
  request: SketchLookupRequest,
): Promise<SketchAnswer> {
  return requestSketch({
    provider: request.provider,
    apiKey: request.apiKey,
    subjects: request.drawings.map((drawing) => drawing.subject),
    fetch: ports.fetch,
    logger: ports.logger,
  });
}
