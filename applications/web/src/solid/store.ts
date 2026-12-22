import type { Solid, SolidStore } from "@/solid/schema";

export function createSolidStore(): SolidStore {
  const solidsById = new Map<string, Solid>();

  return {
    addSolid: (id, solid) => {
      solidsById.set(id, solid);
    },
    findSolid: (id) => solidsById.get(id) ?? null,
    removeSolid: (id) => {
      solidsById.delete(id);
    },
    listSolidIds: () => [...solidsById.keys()],
  };
}

export const solidStore = createSolidStore();
