import type { Coordinates } from "@ovr/contracts/point/schema";

import type {
  CutterState,
  OutlineCutter,
  OutlineCutterRequest,
  OutlineTarget,
  SegmentationWorker,
} from "@/contour/schema";

export function createOutlineCutter(request: OutlineCutterRequest): OutlineCutter {
  const state: CutterState = { ...request, worker: null, pending: new Map(), nextId: 0 };

  return async function cutOutlines(image, targets) {
    const outlines = await requestOutlines(state, image, targets);

    return outlines ?? targets.map(() => null);
  };
}

function requestOutlines(
  state: CutterState,
  image: string,
  targets: readonly OutlineTarget[],
): Promise<(Coordinates[] | null)[] | null> {
  const id = state.nextId;

  state.nextId += 1;

  return new Promise((resolve) => {
    const deadline = setTimeout(() => dropWorker(state), state.deadlineInMilliseconds);

    state.pending.set(id, (outlines) => {
      clearTimeout(deadline);
      state.pending.delete(id);
      resolve(outlines);
    });

    try {
      state.worker ??= startWorker(state);
      state.worker.postMessage({ id, image, targets }, {});
    } catch {
      dropWorker(state);
    }
  });
}

function startWorker(state: CutterState): SegmentationWorker {
  const worker = state.createWorker();

  worker.addEventListener("message", ({ data }) => state.pending.get(data.id)?.(data.outlines));
  worker.addEventListener("error", () => dropWorker(state));

  return worker;
}

function dropWorker(state: CutterState): void {
  state.worker?.terminate();
  state.worker = null;

  for (const settle of state.pending.values()) {
    settle(null);
  }
}
