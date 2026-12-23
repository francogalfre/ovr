import { createOutlineCutter } from "@/contour/client";
import { OUTLINE_DEADLINE_IN_MILLISECONDS } from "@/contour/limits";

const browserOutlines = createOutlineCutter({
  createWorker: () =>
    new Worker(new URL("@/contour/segmenter.ts", import.meta.url), { type: "module" }),
  deadlineInMilliseconds: OUTLINE_DEADLINE_IN_MILLISECONDS,
});

export const cutBrowserOutlines = browserOutlines.cut;

export const stopBrowserOutlines = browserOutlines.stop;
