import type { KeyStorage } from "@ovr/contracts/key/schema";

export type FakeKeyStorage = KeyStorage & {
  storedValues: Map<string, string>;
  shouldFailOnRead: boolean;
  shouldFailOnWrite: boolean;
  shouldFailOnRemove: boolean;
};

export function createFakeKeyStorage(storedValues: Record<string, string> = {}): FakeKeyStorage {
  const storage: FakeKeyStorage = {
    storedValues: new Map(Object.entries(storedValues)),
    shouldFailOnRead: false,
    shouldFailOnWrite: false,
    shouldFailOnRemove: false,
    getItem: (name: string) => {
      if (storage.shouldFailOnRead) {
        throw new Error("Storage read failed");
      }

      return storage.storedValues.get(name) ?? null;
    },
    setItem: (name: string, value: string) => {
      if (storage.shouldFailOnWrite) {
        throw new Error("Storage write failed");
      }

      storage.storedValues.set(name, value);
    },
    removeItem: (name: string) => {
      if (storage.shouldFailOnRemove) {
        throw new Error("Storage remove failed");
      }

      storage.storedValues.delete(name);
    },
  };

  return storage;
}
