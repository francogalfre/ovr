import type {
  CorrectionResult,
  CutterState,
  OutlineCutterRequest,
  OutlineService,
  OutlineTarget,
} from "@ovr/vision/contour/schema";
import {
  canCorrect,
  queueCorrectionJob,
  queueOutlineJob,
  stopCutting,
} from "@ovr/vision/contour/queue";

export function createOutlineCutter(request: OutlineCutterRequest): OutlineService {
  const state: CutterState = {
    ...request,
    worker: null,
    jobs: [],
    deadline: undefined,
    nextId: 0,
    isUnsupported: false,
    isModelDisabled: false,
  };

  return {
    cut: (image: string, targets: readonly OutlineTarget[]) =>
      queueOutlineJob(state, image, targets),
    correct: (image: string, target: OutlineTarget): Promise<CorrectionResult> =>
      queueCorrectionJob(state, image, target),
    isCorrectionAvailable: () => canCorrect(state),
    stop: () => {
      stopCutting(state);
      state.isModelDisabled = false;
    },
  };
}
