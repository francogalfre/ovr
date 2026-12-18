import { describe, expect, test } from "bun:test";

import { createKeyStore } from "@/key/store";

import { createFakeKeyStorage } from "@tests/key/fakes";

const API_KEY_STORAGE_NAME = "ovr.apiKey";

describe("createKeyStore", () => {
  test("keeps the key in memory by default", () => {
    const store = createKeyStore();

    const saveResult = store.saveKey({ apiKey: "AIzaSyMemory", shouldRemember: false });

    expect(saveResult).toEqual({ wasSaved: true, isRemembered: false });
    expect(store.getKey()).toBe("AIzaSyMemory");
  });

  test("stores the key only when remembering is requested", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);

    store.saveKey({ apiKey: "AIzaSyForgetful", shouldRemember: false });
    expect(storage.storedValues.size).toBe(0);

    store.saveKey({ apiKey: "AIzaSyRemembered", shouldRemember: true });
    expect(storage.storedValues.get(API_KEY_STORAGE_NAME)).toBe("AIzaSyRemembered");
  });

  test("loads a remembered key into a new store", () => {
    const storage = createFakeKeyStorage();
    createKeyStore(storage).saveKey({ apiKey: "AIzaSyStored", shouldRemember: true });

    const reloadedStore = createKeyStore(storage);

    expect(reloadedStore.getKey()).toBe("AIzaSyStored");
  });

  test("forgets the key from memory and storage", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);
    store.saveKey({ apiKey: "AIzaSyStored", shouldRemember: true });

    store.forgetKey();

    expect(store.getKey()).toBeNull();
    expect(storage.storedValues.size).toBe(0);
    expect(createKeyStore(storage).getKey()).toBeNull();
  });

  test("clears a remembered key when saved without remembering", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);
    store.saveKey({ apiKey: "AIzaSyStored", shouldRemember: true });

    store.saveKey({ apiKey: "AIzaSyNew", shouldRemember: false });

    expect(store.getKey()).toBe("AIzaSyNew");
    expect(storage.storedValues.size).toBe(0);
  });

  test("rejects an invalid key without replacing the current key", () => {
    const store = createKeyStore();
    store.saveKey({ apiKey: "AIzaSyValid", shouldRemember: false });

    const saveResult = store.saveKey({ apiKey: "AIza invalid", shouldRemember: true });

    expect(saveResult).toEqual({ wasSaved: false, isRemembered: false });
    expect(store.getKey()).toBe("AIzaSyValid");
  });

  test("ignores an invalid stored key", () => {
    const storage = createFakeKeyStorage({ [API_KEY_STORAGE_NAME]: "AIza invalid" });

    const store = createKeyStore(storage);

    expect(store.getKey()).toBeNull();
  });

  test("keeps working when reading storage throws", () => {
    const storage = createFakeKeyStorage({ [API_KEY_STORAGE_NAME]: "AIzaSyStored" });
    storage.shouldFailOnRead = true;

    const store = createKeyStore(storage);

    expect(store.getKey()).toBeNull();
  });

  test("falls back to memory when writing storage throws", () => {
    const storage = createFakeKeyStorage();
    storage.shouldFailOnWrite = true;
    const store = createKeyStore(storage);

    const saveResult = store.saveKey({ apiKey: "AIzaSyMemory", shouldRemember: true });

    expect(saveResult).toEqual({ wasSaved: true, isRemembered: false });
    expect(store.getKey()).toBe("AIzaSyMemory");
  });

  test("forgets the key when removing from storage throws", () => {
    const storage = createFakeKeyStorage();
    storage.shouldFailOnRemove = true;
    const store = createKeyStore(storage);
    store.saveKey({ apiKey: "AIzaSyStored", shouldRemember: true });

    store.forgetKey();

    expect(store.getKey()).toBeNull();
  });

  test("notifies subscribers until they unsubscribe", () => {
    const store = createKeyStore();
    let notificationCount = 0;
    const unsubscribe = store.subscribe(() => {
      notificationCount += 1;
    });

    store.saveKey({ apiKey: "AIzaSyKey", shouldRemember: false });
    store.forgetKey();
    unsubscribe();
    store.saveKey({ apiKey: "AIzaSyIgnored", shouldRemember: false });

    expect(notificationCount).toBe(2);
  });
});
