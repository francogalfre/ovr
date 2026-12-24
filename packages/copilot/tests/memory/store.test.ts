import { describe, expect, test } from "bun:test";

import { StartTaskArgumentsSchema } from "@ovr/contracts/guide/task";
import { RememberArgumentsSchema } from "@ovr/contracts/memory/schema";
import { describeTask } from "@ovr/shared/guide/context";
import { start } from "@ovr/shared/guide/machine";
import { clearTaskWhenOwnerChanges } from "@ovr/copilot/guide/owner";
import { createKeyStore } from "@ovr/copilot/key/store";
import { eraseEverything } from "@ovr/copilot/memory/erase";
import { createPreferenceStore } from "@ovr/copilot/preference/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";
import {
  createFakeFactory,
  createMemoryHarness,
  listDatabaseNames,
} from "@ovr/copilot/tests/memory/fakes";

const TASK = StartTaskArgumentsSchema.parse({
  title: "Silla",
  steps: Array.from({ length: 6 }, (_, index) => ({
    say: `Paso ${index + 1}`,
    draw: [{ name: "tornillo" }],
  })),
});

const KEY = "AIzaSyA-abcdefghijklmnopqrstuvwxyz01234";

function remembered(fact: string, profile: Record<string, string> = {}) {
  return RememberArgumentsSchema.parse({ fact, ...profile });
}

function walkTo(stepNumber: number) {
  return Array.from({ length: stepNumber - 1 }).reduce<ReturnType<typeof start>>(
    (machine) => machine.pass(),
    start(TASK),
  );
}

async function settle(): Promise<void> {
  await Bun.sleep(20);
}

describe("memory store", () => {
  test("keeps everything in memory and writes nothing without opt-in", async () => {
    const harness = createMemoryHarness();
    await harness.memoryStore.restore();

    const isStored = await harness.memoryStore.remember(remembered("Tiene un taladro"));
    harness.taskStore.setMachine(walkTo(2));
    await settle();

    expect(isStored).toBe("session");
    expect(harness.memoryStore.getSnapshot().facts).toEqual(["Tiene un taladro"]);
    expect(await listDatabaseNames(harness.factory)).toEqual([]);
  });

  test("reads back what was written after opting in", async () => {
    const factory = createFakeFactory();
    const first = createMemoryHarness(factory);
    await first.memoryStore.setPersistent(true);
    await first.memoryStore.remember(remembered("Tiene un taladro", { hand: "left" }));

    const second = createMemoryHarness(factory);
    await second.memoryStore.restore();

    expect(second.memoryStore.getSnapshot()).toEqual({
      profile: { hand: "left" },
      facts: ["Tiene un taladro"],
      isPersistent: true,
      hasStorageFailed: false,
      hasEraseFailed: false,
      hasRestoreFailed: false,
      isSavedMemoryUnread: false,
      isDeletedElsewhere: false,
      isTurningOn: false,
      isErasing: false,
      parkedTask: null,
    });
  });

  test("resumes at step 4 after closing on step 4, without and then with the key", async () => {
    const factory = createFakeFactory();
    const first = createMemoryHarness(factory);
    await first.memoryStore.setPersistent(true);
    first.taskStore.setMachine(walkTo(4));
    await settle();

    const second = createMemoryHarness(factory);
    const keyStore = createKeyStore();
    const preferenceStore = createPreferenceStore({ storage: null, browserLanguage: "es-AR" });
    clearTaskWhenOwnerChanges({ taskStore: second.taskStore, keyStore, preferenceStore });
    await second.memoryStore.restore();
    keyStore.saveKey({ provider: "gemini", apiKey: KEY, shouldRemember: false });

    expect(second.taskStore.getMachine()?.stepIndex).toBe(3);
    expect(describeTask(second.taskStore.getMachine())).toContain("Current step 4 of 6");

    keyStore.forgetKey();
    await settle();
    const third = createMemoryHarness(factory);
    await third.memoryStore.restore();

    expect(third.taskStore.getMachine()).toBeNull();
  });

  test("deletes a finished or stopped task from storage", async () => {
    const harness = createMemoryHarness();
    await harness.memoryStore.setPersistent(true);
    harness.taskStore.setMachine(walkTo(6).pass());
    await settle();
    const finished = await harness.database.load();
    harness.taskStore.setMachine(walkTo(2));
    harness.taskStore.setMachine(null);
    await settle();

    expect(finished).toMatchObject({ record: { task: null } });
    expect(await harness.database.load()).toMatchObject({ record: { task: null } });
  });

  test("keeps 20 facts, without duplicates, and deletes one", async () => {
    const harness = createMemoryHarness();
    const facts = Array.from({ length: 21 }, (_, index) => `Dato ${index}`);

    await Promise.all(
      [...facts, "dato 20"].map((fact) => harness.memoryStore.remember(remembered(fact))),
    );

    await harness.memoryStore.deleteFact("Dato 5");

    expect(harness.memoryStore.getSnapshot().facts).toEqual(
      facts.slice(1).filter((fact) => fact !== "Dato 5"),
    );
  });

  test("turning memory off deletes what was stored", async () => {
    const harness = createMemoryHarness();
    await harness.memoryStore.setPersistent(true);
    await harness.memoryStore.remember(remembered("Tiene un taladro"));

    await harness.memoryStore.setPersistent(false);

    expect(await listDatabaseNames(harness.factory)).toEqual([]);
    expect(harness.memoryStore.getSnapshot().facts).toEqual(["Tiene un taladro"]);
  });

  test("delete everything leaves no Ovr entry and resets the memory in use", async () => {
    const harness = createMemoryHarness();
    const storage = createFakeKeyStorage();
    const keyStore = createKeyStore(storage);
    const preferenceStore = createPreferenceStore({ storage, browserLanguage: "es-AR" });
    keyStore.saveKey({ provider: "gemini", apiKey: KEY, shouldRemember: true });
    preferenceStore.saveProvider("openai");
    preferenceStore.saveLanguage("en");
    await harness.memoryStore.setPersistent(true);
    await harness.memoryStore.remember(remembered("Tiene un taladro"));
    harness.taskStore.setMachine(walkTo(3));

    await eraseEverything({
      memoryStore: harness.memoryStore,
      keyStore,
      preferenceStore,
      clearDrawings: () => {},
      clearLogs: () => {},
    });
    await settle();

    expect(await listDatabaseNames(harness.factory)).toEqual([]);
    expect([...storage.storedValues.keys()]).toEqual([]);
    expect(harness.memoryStore.getSnapshot().facts).toEqual([]);
    expect(harness.taskStore.getMachine()).toBeNull();
    expect(keyStore.getKey("gemini")).toBeNull();
    expect(preferenceStore.getProvider()).toBe("gemini");
  });

  test("another open tab cannot write the data back after deletion", async () => {
    const factory = createFakeFactory();
    const first = createMemoryHarness(factory);
    await first.memoryStore.setPersistent(true);
    const second = createMemoryHarness(factory);
    await second.memoryStore.restore();

    await first.memoryStore.erase();
    await second.memoryStore.remember(remembered("Tiene un taladro"));

    expect(await listDatabaseNames(factory)).toEqual([]);
  });

  test("reports a browser that cannot store", async () => {
    const harness = createMemoryHarness();
    harness.factory.open = () => {
      throw new Error("blocked");
    };

    await harness.memoryStore.setPersistent(true);

    expect(harness.memoryStore.getSnapshot()).toMatchObject({
      isPersistent: false,
      hasStorageFailed: true,
    });
  });
});
