import { describe, expect, test } from "bun:test";

import { IDBFactory } from "fake-indexeddb";

import { StartTaskArgumentsSchema } from "@ovr/contracts/guide/task";
import { RememberArgumentsSchema } from "@ovr/contracts/memory/schema";
import { start } from "@ovr/shared/guide/machine";
import { createKeyStore } from "@ovr/copilot/key/store";
import { createMemoryDatabase } from "@ovr/copilot/memory/database";
import { eraseEverything } from "@ovr/copilot/memory/erase";
import type { MemoryStore } from "@ovr/copilot/memory/schema";
import { createPreferenceStore } from "@ovr/copilot/preference/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";
import {
  createFakeFactory,
  createMemoryHarness,
  holdConnection,
  listDatabaseNames,
} from "@ovr/copilot/tests/memory/fakes";

const TASK = StartTaskArgumentsSchema.parse({
  title: "Silla",
  steps: [{ say: "Uno" }, { say: "Dos" }],
});

const FACT = RememberArgumentsSchema.parse({ fact: "Tiene un taladro" });

class RefusingFactory extends IDBFactory {
  override open(): never {
    throw new DOMException("denied", "SecurityError");
  }

  override deleteDatabase(): never {
    throw new DOMException("denied", "SecurityError");
  }
}

function erase(memoryStore: MemoryStore) {
  const storage = createFakeKeyStorage();
  const keyStore = createKeyStore(storage);
  const preferenceStore = createPreferenceStore({ storage, browserLanguage: "es-AR" });
  keyStore.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: true });

  const erasing = eraseEverything({
    memoryStore,
    keyStore,
    preferenceStore,
    clearDrawings: () => {},
    clearLogs: () => {},
  });

  return { erasing, keyStore, storage };
}

function createHeldQueue() {
  const factory = createFakeFactory();
  const gate = Promise.withResolvers<void>();
  const source = createMemoryDatabase(factory);
  const harness = createMemoryHarness(factory, {
    load: async () => {
      await gate.promise;

      return source.load();
    },
  });
  const restoring = harness.memoryStore.restore();

  return { ...harness, release: gate.resolve, restoring };
}

describe("delete everything without storage", () => {
  test("removes keys and preferences without IndexedDB", async () => {
    const harness = createMemoryHarness(createFakeFactory(), createMemoryDatabase(undefined));
    const erasure = erase(harness.memoryStore);

    expect(await erasure.erasing).toBe(true);
    expect(erasure.keyStore.getKey("gemini")).toBeNull();
    expect([...erasure.storage.storedValues.keys()]).toEqual([]);
  });

  test("succeeds when the browser refuses storage for good", async () => {
    const database = createMemoryDatabase(new RefusingFactory());
    const harness = createMemoryHarness(createFakeFactory(), database);

    expect(await erase(harness.memoryStore).erasing).toBe(true);
  });

  test("waits for a blocked removal and succeeds when it is unblocked", async () => {
    const factory = createFakeFactory();
    const holder = await holdConnection(factory);
    const harness = createMemoryHarness(factory);
    const erasure = erase(harness.memoryStore);
    await Bun.sleep(30);
    const isStillErasing = harness.memoryStore.getSnapshot().isErasing;

    holder.close();

    expect(isStillErasing).toBe(true);
    expect(await erasure.erasing).toBe(true);
    expect(await listDatabaseNames(factory)).toEqual([]);
  });
});

describe("memory races", () => {
  test("turning memory on behind a queued save leaves the switch on", async () => {
    const harness = createHeldQueue();
    const saving = harness.memoryStore.remember(FACT);
    const turningOn = harness.memoryStore.setPersistent(true);
    const whileQueued = harness.memoryStore.getSnapshot();

    harness.release();
    await Promise.all([harness.restoring, saving, turningOn]);

    expect(whileQueued).toMatchObject({ isPersistent: false, isTurningOn: true });
    expect(harness.memoryStore.getSnapshot()).toMatchObject({
      isPersistent: true,
      isTurningOn: false,
    });
    expect(await harness.database.load()).toMatchObject({
      record: { facts: ["Tiene un taladro"] },
    });
  });

  test("deleting everything behind a queued save leaves nothing", async () => {
    const factory = createFakeFactory();
    const harness = createMemoryHarness(factory);
    await harness.memoryStore.setPersistent(true);
    harness.taskStore.setMachine(start(TASK));

    const saving = harness.memoryStore.remember(FACT);
    const first = harness.memoryStore.erase();
    const second = harness.memoryStore.erase();
    await saving;

    expect(await second).toBe(false);
    expect(await first).toBe(true);
    await Bun.sleep(20);
    expect(await listDatabaseNames(factory)).toEqual([]);
    expect(harness.memoryStore.getSnapshot()).toMatchObject({ facts: [], isErasing: false });
  });

  test("turning memory off while it is turning on wins", async () => {
    const harness = createHeldQueue();
    const turningOn = harness.memoryStore.setPersistent(true);
    const turningOff = harness.memoryStore.setPersistent(false);

    harness.release();
    await Promise.all([harness.restoring, turningOn, turningOff]);

    expect(harness.memoryStore.getSnapshot()).toMatchObject({
      isPersistent: false,
      isTurningOn: false,
    });
    expect(await listDatabaseNames(harness.factory)).toEqual([]);
  });

  test("on, off and on again ends on", async () => {
    const harness = createMemoryHarness();
    const changes = [true, false, true].map((isOn) => harness.memoryStore.setPersistent(isOn));
    await Promise.all(changes);

    expect(harness.memoryStore.getSnapshot().isPersistent).toBe(true);
    expect(await harness.database.load()).toMatchObject({ status: "readable" });
  });
});
