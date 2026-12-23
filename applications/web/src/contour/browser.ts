import { createOutlineCutter } from "@/contour/client";
import { OUTLINE_DEADLINE_IN_MILLISECONDS } from "@/contour/limits";

export const cutBrowserOutlines = createOutlineCutter({
  createWorker: () =>
    new Worker(new URL("@/contour/segmenter.ts", import.meta.url), { type: "module" }),
  deadlineInMilliseconds: OUTLINE_DEADLINE_IN_MILLISECONDS,
});
