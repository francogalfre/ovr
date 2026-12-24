import { describe, expect, test } from "bun:test";

import { KEY_STORAGE_NAMES } from "@ovr/contracts/key/schema";
import { createKeyStore } from "@ovr/copilot/key/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";

describe("createKeyStore", () => {
  test("keeps keys in memory per provider by default", () => {
    const store = createKeyStore();
    const gemini = store.saveKey({
      provider: "gemini",
      apiKey: "AIzaSyMemory",
      shouldRemember: false,
    });
    const openai = store.saveKey({
      provider: "openai",
      apiKey: "sk-memory",
      shouldRemember: false,
    });
    expect(gemini).toEqual({ wasSaved: true, isRemembered: false });
    expect(openai).toEqual({ wasSaved: true, isRemembered: false });
    expect(store.getKey("gemini")).toBe("AIzaSyMemory");
    expect(store.getKey("openai")).toBe("sk-memory");
  });

  test("stores each provider key only when remembering is requested", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyForgetful", shouldRemember: false });
    expect(storage.storedValues.size).toBe(0);
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyRemembered", shouldRemember: true });
    store.saveKey({ provider: "openai", apiKey: "sk-remembered", shouldRemember: true });
    expect(storage.storedValues.get(KEY_STORAGE_NAMES.gemini)).toBe("AIzaSyRemembered");
    expect(storage.storedValues.get(KEY_STORAGE_NAMES.openai)).toBe("sk-remembered");
  });

  test("loads remembered keys into a new store", () => {
    const storage = createFakeKeyStorage();
    const sender = createKeyStore(storage);
    sender.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: true });
    sender.saveKey({ provider: "openai", apiKey: "sk-stored", shouldRemember: true });
    const reloaded = createKeyStore(storage);
    expect(reloaded.getKey("gemini")).toBe("AIzaSyStored");
    expect(reloaded.getKey("openai")).toBe("sk-stored");
  });

  test("forgets all keys from memory and storage", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: true });
    store.saveKey({ provider: "openai", apiKey: "sk-stored", shouldRemember: true });
    store.forgetKey();
    expect(store.getKey("gemini")).toBeNull();
    expect(store.getKey("openai")).toBeNull();
    expect(storage.storedValues.size).toBe(0);
  });

  test("clears a remembered key when saved without remembering", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyStored", shouldRemember: true });
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyNew", shouldRemember: false });
    expect(store.getKey("gemini")).toBe("AIzaSyNew");
    expect(storage.storedValues.get(KEY_STORAGE_NAMES.gemini)).toBeUndefined();
  });

  test("rejects an invalid key without replacing the current key", () => {
    const store = createKeyStore();
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyValid", shouldRemember: false });
    const saveResult = store.saveKey({
      provider: "gemini",
      apiKey: "AIza invalid",
      shouldRemember: true,
    });
    expect(saveResult).toEqual({ wasSaved: false, isRemembered: false });
    expect(store.getKey("gemini")).toBe("AIzaSyValid");
  });

  test("ignores an invalid stored key", () => {
    const storage = createFakeKeyStorage({ [KEY_STORAGE_NAMES.gemini]: "AIza invalid" });
    expect(createKeyStore(storage).getKey("gemini")).toBeNull();
  });

  test("keeps working when storage throws and falls back to memory", () => {
    const storage = createFakeKeyStorage();
    storage.shouldFailOnWrite = true;
    const store = createKeyStore(storage);
    const result = store.saveKey({ provider: "openai", apiKey: "sk-memory", shouldRemember: true });
    expect(result).toEqual({ wasSaved: true, isRemembered: false });
    expect(store.getKey("openai")).toBe("sk-memory");
  });

  test("notifies subscribers until they unsubscribe", () => {
    const store = createKeyStore();
    let count = 0;
    const unsubscribe = store.subscribe(() => {
      count += 1;
    });
    store.saveKey({ provider: "gemini", apiKey: "AIzaSyKey", shouldRemember: false });
    store.forgetKey();
    unsubscribe();
    store.saveKey({ provider: "openai", apiKey: "sk-ignored", shouldRemember: false });
    expect(count).toBe(2);
  });
});
