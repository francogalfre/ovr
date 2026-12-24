import { describe, expect, test } from "bun:test";

import { createMemoryDatabase } from "@ovr/copilot/memory/database";
import {
  createFakeFactory,
  holdConnection,
  holdWrites,
  listDatabaseNames,
  putRaw,
} from "@ovr/copilot/tests/memory/fakes";

const RECORD = { version: 1, profile: {}, facts: ["Tiene un taladro"], task: null } as const;

describe("memory database", () => {
  test("loads nothing and creates nothing on a fresh device", async () => {
    const factory = createFakeFactory();

    expect(await createMemoryDatabase(factory).load()).toEqual({ status: "absent" });
    expect(await listDatabaseNames(factory)).toEqual([]);
  });

  test("writes and reads a record", async () => {
    const database = createMemoryDatabase(createFakeFactory());

    await database.create({ ...RECORD, facts: [...RECORD.facts] });

    expect(await database.load()).toEqual({
      status: "readable",
      record: { ...RECORD, facts: [...RECORD.facts] },
    });
  });

  test("does not create the database on update", async () => {
    const factory = createFakeFactory();

    await createMemoryDatabase(factory).update({ ...RECORD, facts: [] });

    expect(await listDatabaseNames(factory)).toEqual([]);
  });

  test.each([
    ["not JSON", "{"],
    ["another shape", '{"facts":[]}'],
  ])("drops an unreadable record: %s", async (_, stored) => {
    const factory = createFakeFactory();
    await putRaw(factory, stored);

    expect(await createMemoryDatabase(factory).load()).toEqual({ status: "absent" });
    expect(await listDatabaseNames(factory)).toEqual([]);
  });

  test("never overwrites a record from a newer version", async () => {
    const factory = createFakeFactory();
    await putRaw(factory, JSON.stringify({ version: 9 }));
    const database = createMemoryDatabase(factory);

    expect(await database.load()).toEqual({ status: "newer" });
    expect(database.create({ ...RECORD, facts: [] })).rejects.toThrow("not written");
    expect(database.update({ ...RECORD, facts: [] })).rejects.toThrow("not written");
    expect(await database.load()).toEqual({ status: "newer" });
  });

  test("gives up on a blocked removal and on a stuck write", async () => {
    const factory = createFakeFactory();
    const holder = await holdConnection(factory);
    const database = createMemoryDatabase(factory, 50);
    const release = holdWrites(holder);

    expect(database.update({ ...RECORD, facts: [] })).rejects.toThrow("in time");
    await Bun.sleep(80);
    release();
    expect(database.remove()).rejects.toThrow();
    await Bun.sleep(80);
    holder.close();
  });

  test("closes a connection that opens after the deadline", async () => {
    const factory = createFakeFactory();
    const holder = await holdConnection(factory);
    const database = createMemoryDatabase(factory, 30);
    factory.deleteDatabase("ovr");

    expect(database.load()).rejects.toThrow("in time");
    await Bun.sleep(60);
    holder.close();
    await Bun.sleep(30);

    await database.remove();
    expect(await listDatabaseNames(factory)).toEqual([]);
  });
});
