import { describe, expect, test } from "bun:test";

import { StartTaskArgumentsSchema } from "@ovr/contracts/guide/task";
import { RememberArgumentsSchema } from "@ovr/contracts/memory/schema";
import { start } from "@ovr/shared/guide/machine";
import { createKeyStore } from "@ovr/copilot/key/store";
import { createMemoryDatabase } from "@ovr/copilot/memory/database";
import { eraseEverything } from "@ovr/copilot/memory/erase";
import { restoreWithin } from "@ovr/copilot/memory/startup";
import { createPreferenceStore } from "@ovr/copilot/preference/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";
import {
  createFakeFactory,
  createMemoryHarness,
  holdConnection,
  holdWrites,
  listDatabaseNames,
  putRaw,
} from "@ovr/copilot/tests/memory/fakes";

const TASK = StartTaskArgumentsSchema.parse({
  title: "Silla",
  steps: [{ say: "Uno" }, { say: "Dos" }],
});

const FACT = RememberArgumentsSchema.parse({ fact: "Tiene un taladro" });

const RECORD = {
  version: 1,
  profile: { hand: "left" },
  facts: ["Vive en un tercero"],
  task: { task: TASK, stepIndex: 1 },
};

async function failRemoval(): Promise<void> {
  throw new Error("blocked");
}

function createKeys() {
  const storage = createFakeKeyStorage();
  const keyStore = createKeyStore(storage);
  const preferenceStore = createPreferenceStore({ storage, browserLanguage: "es-AR" });
  keyStore.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: true });

  return { storage, keyStore, preferenceStore };
}

describe("memory failures", () => {
  test("delete everything reports a failed removal and retries it at the next start", async () => {
    const factory = createFakeFactory();
    const storage = createFakeKeyStorage();
    const first = createMemoryHarness(factory, { remove: failRemoval }, storage);
    const keys = createKeys();
    await first.memoryStore.setPersistent(true);
    await first.memoryStore.remember(FACT);

    const isErased = await eraseEverything({
      memoryStore: first.memoryStore,
      keyStore: keys.keyStore,
      preferenceStore: keys.preferenceStore,
      clearDrawings: () => {},
      clearLogs: () => {},
    });

    expect(isErased).toBe(false);
    expect(keys.keyStore.getKey("gemini")).not.toBeNull();
    expect(first.memoryStore.getSnapshot()).toMatchObject({
      hasEraseFailed: true,
      isPersistent: false,
    });
    expect([...storage.storedValues.values()]).toEqual(["pending"]);

    const second = createMemoryHarness(factory, {}, storage);
    await second.memoryStore.restore();

    expect(second.memoryStore.getSnapshot()).toMatchObject({ facts: [], isPersistent: false });
    expect(await listDatabaseNames(factory)).toEqual([]);
    expect([...storage.storedValues.keys()]).toEqual([]);
  });

  test("merges the stored record when the switch is turned on after a failed restore", async () => {
    const factory = createFakeFactory();
    await putRaw(factory, JSON.stringify(RECORD));
    let loadCount = 0;
    const harness = createMemoryHarness(factory);
    const failing = createMemoryHarness(factory, {
      load: async () => {
        loadCount += 1;

        if (loadCount === 1) {
          throw new Error("busy");
        }

        return harness.database.load();
      },
    });
    await failing.memoryStore.restore();

    expect(failing.memoryStore.getSnapshot()).toMatchObject({
      hasStorageFailed: false,
      isSavedMemoryUnread: true,
    });
    expect(await failing.memoryStore.remember(FACT)).toBe("unavailable");

    await failing.memoryStore.setPersistent(true);

    expect(failing.memoryStore.getSnapshot().facts).toEqual([
      "Vive en un tercero",
      "Tiene un taladro",
    ]);
    expect(failing.memoryStore.getSnapshot().isSavedMemoryUnread).toBe(false);
    expect(failing.taskStore.getMachine()?.stepIndex).toBe(1);
  });

  test("leaves a newer record alone and says it could not be saved", async () => {
    const factory = createFakeFactory();
    await putRaw(factory, JSON.stringify({ version: 9 }));
    const harness = createMemoryHarness(factory);
    await harness.memoryStore.restore();
    const beforeSwitch = harness.memoryStore.getSnapshot();

    await harness.memoryStore.setPersistent(true);

    expect(beforeSwitch).toMatchObject({
      isPersistent: false,
      hasStorageFailed: false,
      isSavedMemoryUnread: true,
    });
    expect(harness.memoryStore.getSnapshot()).toMatchObject({
      isPersistent: false,
      hasStorageFailed: true,
    });
    expect(await harness.database.load()).toEqual({ status: "newer" });
  });

  test("remember answers even when the database is stuck", async () => {
    const factory = createFakeFactory();
    const holder = await holdConnection(factory);
    const harness = createMemoryHarness(factory, createMemoryDatabase(factory, 30));
    await harness.memoryStore.setPersistent(true);
    const release = holdWrites(holder);

    expect(await harness.memoryStore.remember(FACT)).toBe("failed");

    release();
    holder.close();
  });

  test("remember says when saving failed and when another tab deleted the memory", async () => {
    const factory = createFakeFactory();
    const failing = createMemoryHarness(factory, {
      update: async () => {
        throw new Error("quota");
      },
    });
    await failing.memoryStore.setPersistent(true);

    expect(await failing.memoryStore.remember(FACT)).toBe("failed");

    const other = createMemoryHarness(factory);
    await other.memoryStore.restore();
    await failing.database.remove();

    expect(await other.memoryStore.remember(FACT)).toBe("deleted");
    expect(await other.memoryStore.remember(FACT)).toBe("deleted");
    expect(other.memoryStore.getSnapshot().isPersistent).toBe(false);
  });

  test("applies a late record but not over a session that already started", async () => {
    const factory = createFakeFactory();
    await putRaw(factory, JSON.stringify(RECORD));
    const source = createMemoryHarness(factory);
    const slow = createMemoryHarness(factory, {
      load: async () => {
        await Bun.sleep(30);

        return source.database.load();
      },
    });

    await restoreWithin(slow.memoryStore, 1);

    expect(slow.memoryStore.getSnapshot().isPersistent).toBe(false);

    slow.memoryStore.noteSessionStart();
    await Bun.sleep(80);

    expect(slow.memoryStore.getSnapshot().facts).toEqual(["Vive en un tercero"]);
    expect(slow.taskStore.getMachine()).toBeNull();
    expect(slow.memoryStore.getSnapshot().parkedTask?.stepIndex).toBe(1);
    expect(await source.database.load()).toMatchObject({ record: { task: { stepIndex: 1 } } });

    slow.memoryStore.deleteTask();
    await Bun.sleep(60);

    expect(slow.memoryStore.getSnapshot().parkedTask).toBeNull();
    expect(await source.database.load()).toMatchObject({ record: { task: null } });
  });

  test("ending a conversation keeps the task only while memory is on", async () => {
    const off = createMemoryHarness();
    const on = createMemoryHarness();
    await on.memoryStore.setPersistent(true);
    off.taskStore.setMachine(start(TASK).pass());
    on.taskStore.setMachine(start(TASK).pass());

    off.memoryStore.endConversation();
    on.memoryStore.endConversation();

    expect(off.taskStore.getMachine()).toBeNull();
    expect(on.taskStore.getMachine()?.stepIndex).toBe(1);

    on.memoryStore.deleteTask();
    await Bun.sleep(20);

    expect(await on.database.load()).toMatchObject({ record: { task: null } });
  });
});
