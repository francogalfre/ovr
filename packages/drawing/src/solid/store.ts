import type { Solid, SolidJob, SolidStore } from "@ovr/drawing/solid/schema";

export function createSolidStore(): SolidStore {
  const solidsById = new Map<string, Solid>();
  const jobsByKey = new Map<string, SolidJob>();
  const signIds = new Set<string>();
  let clearCount = 0;

  return {
    findJob: (key) => jobsByKey.get(key) ?? null,
    addJob: (key, job) => {
      jobsByKey.set(key, job);
    },
    removeJob: (key, job) => {
      if (jobsByKey.get(key) === job) {
        jobsByKey.delete(key);
      }
    },
    addSign: (id) => {
      signIds.add(id);
    },
    removeSign: (id) => {
      signIds.delete(id);
    },
    listSignIds: () => [...signIds],
    addSolid: (id, solid) => {
      solidsById.set(id, solid);
    },
    findSolid: (id) => solidsById.get(id) ?? null,
    removeSolid: (id) => {
      solidsById.delete(id);
    },
    listSolidIds: () => [...solidsById.keys()],
    markCleared: () => {
      clearCount += 1;
    },
    readClearCount: () => clearCount,
  };
}

export const solidStore = createSolidStore();
