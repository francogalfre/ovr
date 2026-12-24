import { createOutlineCutter } from "@ovr/vision/contour/client";
import {
  CORRECTION_DEADLINE_IN_MILLISECONDS,
  OUTLINE_DEADLINE_IN_MILLISECONDS,
} from "@ovr/vision/contour/limits";

const browserOutlines = createOutlineCutter({
  createWorker: () =>
    new Worker(new URL("@ovr/vision/contour/segmenter", import.meta.url), { type: "module" }),
  deadlineInMilliseconds: OUTLINE_DEADLINE_IN_MILLISECONDS,
  correctionDeadlineInMilliseconds: CORRECTION_DEADLINE_IN_MILLISECONDS,
});

export const cutBrowserOutlines = browserOutlines.cut;

export const correctBrowserOutline = browserOutlines.correct;

export const isBrowserCorrectionAvailable = browserOutlines.isCorrectionAvailable;

export const stopBrowserOutlines = browserOutlines.stop;
