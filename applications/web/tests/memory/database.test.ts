import { describe, expect, test } from "bun:test";

import { createMemoryDatabase } from "@/memory/database";
import { DATABASE_NAME, DATABASE_VERSION, OBJECT_STORE_NAME, RECORD_KEY } from "@/memory/limits";

import { createFakeFactory, listDatabaseNames } from "@tests/memory/fakes";

const RECORD = { version: 1, profile: {}, facts: ["Tiene un taladro"], task: null } as const;

function putRaw(factory: IDBFactory, stored: string): Promise<void> {
  const written = Promise.withResolvers<void>();
  const openRequest = factory.open(DATABASE_NAME, DATABASE_VERSION);

  openRequest.onupgradeneeded = () => openRequest.result.createObjectStore(OBJECT_STORE_NAME);
  openRequest.onsuccess = () => {
    const transaction = openRequest.result.transaction(OBJECT_STORE_NAME, "readwrite");
    transaction.objectStore(OBJECT_STORE_NAME).put(stored, RECORD_KEY);
    transaction.oncomplete = () => {
      openRequest.result.close();
      written.resolve();
    };
  };

  return written.promise;
}

describe("memory database", () => {
  test("loads nothing and creates nothing on a fresh device", async () => {
    const factory = createFakeFactory();

    expect(await createMemoryDatabase(factory).load()).toBeNull();
    expect(await listDatabaseNames(factory)).toEqual([]);
  });

  test("writes and reads a record", async () => {
    const database = createMemoryDatabase(createFakeFactory());

    await database.create({ ...RECORD, facts: [...RECORD.facts] });

    expect(await database.load()).toEqual({ ...RECORD, facts: [...RECORD.facts] });
  });

  test("does not create the database on update", async () => {
    const factory = createFakeFactory();

    await createMemoryDatabase(factory).update({ ...RECORD, facts: [] });

    expect(await listDatabaseNames(factory)).toEqual([]);
  });

  test.each([
    ["not JSON", "{"],
    ["another shape", '{"version":1}'],
    ["a newer version", JSON.stringify({ ...RECORD, version: 9 })],
    ["a key among the facts", JSON.stringify({ ...RECORD, facts: ["sk-abcdefgh12345678"] })],
  ])("drops an unreadable record: %s", async (_, stored) => {
    const factory = createFakeFactory();
    await putRaw(factory, stored);

    expect(await createMemoryDatabase(factory).load()).toBeNull();
    expect(await listDatabaseNames(factory)).toEqual([]);
  });
});
