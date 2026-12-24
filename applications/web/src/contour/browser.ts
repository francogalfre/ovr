import { createOutlineCutter } from "@/contour/client";
import {
  CORRECTION_DEADLINE_IN_MILLISECONDS,
  OUTLINE_DEADLINE_IN_MILLISECONDS,
} from "@/contour/limits";

const browserOutlines = createOutlineCutter({
  createWorker: () =>
    new Worker(new URL("@/contour/segmenter.ts", import.meta.url), { type: "module" }),
  deadlineInMilliseconds: OUTLINE_DEADLINE_IN_MILLISECONDS,
  correctionDeadlineInMilliseconds: CORRECTION_DEADLINE_IN_MILLISECONDS,
});

export const cutBrowserOutlines = browserOutlines.cut;

export const correctBrowserOutline = browserOutlines.correct;

export const isBrowserCorrectionAvailable = browserOutlines.isCorrectionAvailable;

export const stopBrowserOutlines = browserOutlines.stop;
