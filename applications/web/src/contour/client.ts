import type { Coordinates } from "@ovr/contracts/point/schema";

import type {
  CutJob,
  CutterState,
  OutlineCutterRequest,
  OutlineService,
  OutlineTarget,
  SegmentationResponse,
  SegmentationWorker,
} from "@/contour/schema";

export function createOutlineCutter(request: OutlineCutterRequest): OutlineService {
  const state: CutterState = {
    ...request,
    worker: null,
    jobs: [],
    deadline: undefined,
    nextId: 0,
    isUnsupported: false,
  };

  return {
    cut: (image, targets) => queueCut(state, image, targets),
    stop: () => stopCutting(state),
  };
}

function queueCut(
  state: CutterState,
  image: string,
  targets: readonly OutlineTarget[],
): Promise<(Coordinates[] | null)[]> {
  if (state.isUnsupported) {
    return Promise.resolve(targets.map(() => null));
  }

  return new Promise((resolve) => {
    state.jobs.push({ id: state.nextId, image, targets, outlines: [], resolve });
    state.nextId += 1;

    if (state.jobs.length === 1) {
      startJob(state);
    }
  });
}

function startJob(state: CutterState): void {
  const [job] = state.jobs;

  if (job === undefined) {
    return;
  }

  if (job.outlines.length >= job.targets.length) {
    finishJob(state);
    return;
  }

  armDeadline(state);

  try {
    state.worker ??= startWorker(state);
    postJob(state.worker, job);
  } catch {
    abandonJob(state);
  }
}

function postJob(worker: SegmentationWorker, { id, image, targets, outlines }: CutJob): void {
  worker.postMessage({ id, image, targets: targets.slice(outlines.length) }, {});
}

function armDeadline(state: CutterState): void {
  clearTimeout(state.deadline);
  state.deadline = setTimeout(() => skipLateTarget(state), state.deadlineInMilliseconds);
}

function skipLateTarget(state: CutterState): void {
  dropWorker(state);
  state.jobs[0]?.outlines.push(null);
  startJob(state);
}

function finishJob(state: CutterState): void {
  clearTimeout(state.deadline);

  const job = state.jobs.shift();

  job?.resolve(job.outlines);
  startJob(state);
}

function abandonJob(state: CutterState): void {
  dropWorker(state);

  const [job] = state.jobs;

  if (job !== undefined) {
    leaveUncut(job);
  }

  finishJob(state);
}

function leaveUncut({ targets, outlines }: CutJob): void {
  outlines.push(...targets.slice(outlines.length).map(() => null));
}

function stopCutting(state: CutterState): void {
  clearTimeout(state.deadline);
  dropWorker(state);

  for (const job of state.jobs.splice(0)) {
    leaveUncut(job);
    job.resolve(job.outlines);
  }
}

function startWorker(state: CutterState): SegmentationWorker {
  const worker = state.createWorker();

  worker.addEventListener("message", ({ data }) => {
    if (state.worker === worker) {
      receiveResponse(state, data);
    }
  });
  worker.addEventListener("error", () => {
    if (state.worker === worker) {
      abandonJob(state);
    }
  });

  return worker;
}

function receiveResponse(state: CutterState, response: SegmentationResponse): void {
  if (response.kind === "unsupported") {
    state.isUnsupported = true;
    stopCutting(state);
    return;
  }

  const [job] = state.jobs;

  if (job?.id !== response.id) {
    return;
  }

  if (response.kind === "failed") {
    leaveUncut(job);
  } else {
    job.outlines.push(response.outline);
  }

  if (job.outlines.length < job.targets.length) {
    armDeadline(state);
    return;
  }

  finishJob(state);
}

function dropWorker(state: CutterState): void {
  state.worker?.terminate();
  state.worker = null;
}
