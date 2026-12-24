import type { Coordinates } from "@ovr/contracts/point/schema";

import type {
  CorrectionCutJob,
  CorrectionResult,
  CutterState,
  CutJob,
  OutlineCutJob,
  OutlineTarget,
  SegmentationResponse,
  SegmentationWorker,
} from "@ovr/vision/contour/schema";

export function canCorrect(state: CutterState): boolean {
  return !state.isUnsupported && !state.isModelDisabled;
}

export function queueOutlineJob(
  state: CutterState,
  image: string,
  targets: readonly OutlineTarget[],
): Promise<(Coordinates[] | null)[]> {
  if (state.isUnsupported) {
    return Promise.resolve(targets.map(() => null));
  }

  return new Promise((resolve) => {
    const job: OutlineCutJob = {
      kind: "outline",
      id: state.nextId,
      image,
      targets,
      outlines: [],
      resolve,
    };

    state.nextId += 1;

    if (state.jobs.length === 0) {
      state.jobs.push(job);
    } else {
      insertBeforeCorrections(state, job);
    }

    if (state.jobs.length === 1) {
      startJob(state);
    }
  });
}

function insertBeforeCorrections(state: CutterState, job: OutlineCutJob): void {
  const firstCorrection = state.jobs.findIndex(
    (queued, index) => index > 0 && queued.kind === "correction",
  );

  state.jobs.splice(firstCorrection === -1 ? state.jobs.length : firstCorrection, 0, job);
}

export function queueCorrectionJob(
  state: CutterState,
  image: string,
  target: OutlineTarget,
): Promise<CorrectionResult> {
  if (!canCorrect(state)) {
    return Promise.resolve({ kind: "stopped" });
  }

  return new Promise((resolve) => {
    const job: CorrectionCutJob = {
      kind: "correction",
      id: state.nextId,
      image,
      target,
      result: null,
      resolve,
    };

    state.nextId += 1;
    state.jobs.push(job);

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

  if (job.kind === "correction" && !canCorrect(state)) {
    job.result = { kind: "stopped" };
    finishJob(state);
    return;
  }

  if (job.kind === "outline" && job.outlines.length >= job.targets.length) {
    finishJob(state);
    return;
  }

  armDeadline(state, job);

  try {
    state.worker ??= startWorker(state);
    postJob(state.worker, job, state);
  } catch {
    abandonJob(state);
  }
}

function postJob(worker: SegmentationWorker, job: CutJob, state: CutterState): void {
  const targets = job.kind === "outline" ? job.targets.slice(job.outlines.length) : [job.target];

  worker.postMessage(
    {
      id: job.id,
      image: job.image,
      targets,
      kind: job.kind,
      useModel: !state.isModelDisabled,
    },
    {},
  );
}

function armDeadline(state: CutterState, job: CutJob): void {
  const deadlineInMilliseconds =
    job.kind === "correction"
      ? state.correctionDeadlineInMilliseconds
      : state.deadlineInMilliseconds;

  clearTimeout(state.deadline);
  state.deadline = setTimeout(() => skipLateTarget(state), deadlineInMilliseconds);
}

function skipLateTarget(state: CutterState): void {
  const [job] = state.jobs;

  dropWorker(state);

  if (job === undefined) {
    return;
  }

  if (job.kind === "correction") {
    job.result = { kind: "stopped" };
    finishJob(state);
    return;
  }

  state.isModelDisabled = true;
  job.outlines.push(null);
  startJob(state);
}

function finishJob(state: CutterState): void {
  clearTimeout(state.deadline);

  const job = state.jobs.shift();

  if (job?.kind === "outline") {
    job.resolve(job.outlines);
  } else if (job?.kind === "correction") {
    job.resolve(job.result ?? { kind: "stopped" });
  }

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

function leaveUncut(job: CutJob): void {
  if (job.kind === "outline") {
    job.outlines.push(...job.targets.slice(job.outlines.length).map(() => null));
    return;
  }

  job.result ??= { kind: "unchanged" };
}

export function stopCutting(state: CutterState): void {
  clearTimeout(state.deadline);
  dropWorker(state);

  for (const job of state.jobs.splice(0)) {
    if (job.kind === "outline") {
      leaveUncut(job);
      job.resolve(job.outlines);
      continue;
    }

    job.resolve(job.result ?? { kind: "stopped" });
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

  if (response.kind === "model") {
    state.isModelDisabled = true;
    return;
  }

  const [job] = state.jobs;

  if (job?.id !== response.id) {
    return;
  }

  if (job.kind === "correction") {
    finishCorrection(state, job, response);
    return;
  }

  receiveOutlineResponse(state, job, response);
}

function receiveOutlineResponse(
  state: CutterState,
  job: OutlineCutJob,
  response: SegmentationResponse,
): void {
  if (response.kind === "failed") {
    leaveUncut(job);
  } else if (response.kind === "outline") {
    job.outlines.push(response.outline);
  }

  if (job.outlines.length < job.targets.length) {
    armDeadline(state, job);
    return;
  }

  finishJob(state);
}

function finishCorrection(
  state: CutterState,
  job: CorrectionCutJob,
  response: SegmentationResponse,
): void {
  if (response.kind !== "outline") {
    job.result = { kind: "unchanged" };
  } else if (response.outline !== null) {
    job.result = { kind: "outline", outline: response.outline };
  } else if (response.reason === "pending") {
    job.result = { kind: "pending" };
  } else if (response.reason === "stopped") {
    state.isModelDisabled = true;
    job.result = { kind: "stopped" };
  } else {
    job.result = { kind: "unchanged" };
  }

  finishJob(state);
}

function dropWorker(state: CutterState): void {
  state.worker?.terminate();
  state.worker = null;
}
