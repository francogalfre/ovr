import { describe, expect, test } from "bun:test";

import { createKeyStore } from "@ovr/copilot/key/store";
import { clearTaskWhenOwnerChanges } from "@ovr/copilot/guide/owner";
import { createTaskStore } from "@ovr/copilot/guide/store";
import { createPreferenceStore } from "@ovr/copilot/preference/store";
import { start } from "@ovr/shared/guide/machine";

const TASK = { title: "Silla", items: [], steps: [{ say: "Sentate", draw: [], errors: [] }] };

function createStores() {
  const taskStore = createTaskStore();
  const keyStore = createKeyStore();
  const preferenceStore = createPreferenceStore({ storage: null, browserLanguage: "es-AR" });
  keyStore.saveKey({
    provider: "gemini",
    apiKey: "AIzaSyA-abcdefghijklmnopqrstuvwxyz01234",
    shouldRemember: false,
  });
  const ownership = clearTaskWhenOwnerChanges({ taskStore, keyStore, preferenceStore });
  taskStore.setMachine(start(TASK));

  return { taskStore, keyStore, preferenceStore, ownership };
}

describe("clearTaskWhenOwnerChanges", () => {
  test("keeps the task while nothing changes", () => {
    const { taskStore, preferenceStore } = createStores();

    preferenceStore.saveProvider("gemini");

    expect(taskStore.getMachine()).not.toBeNull();
  });

  test("clears the task when the key is forgotten", () => {
    const { taskStore, keyStore } = createStores();

    keyStore.forgetKey();

    expect(taskStore.getMachine()).toBeNull();
  });

  test("clears the task when the provider or the language changes after a session", () => {
    const provider = createStores();
    const language = createStores();
    provider.ownership.noteSessionStart();
    language.ownership.noteSessionStart();

    provider.preferenceStore.saveProvider("openai");
    language.preferenceStore.saveLanguage("en");

    expect(provider.taskStore.getMachine()).toBeNull();
    expect(language.taskStore.getMachine()).toBeNull();
  });

  test("keeps the task when the choice changes before any session", () => {
    const { taskStore, preferenceStore } = createStores();

    preferenceStore.saveProvider("openai");
    preferenceStore.saveLanguage("en");

    expect(taskStore.getMachine()).not.toBeNull();
  });
});
