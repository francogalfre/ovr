import { describe, expect, test } from "bun:test";

import { KEY_STORAGE_NAMES } from "@ovr/contracts/key/schema";
import { selectKeyMessages } from "@ovr/ui/key/messages";
import { createKeyStore } from "@ovr/copilot/key/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";

import { startFromHome } from "@/application/home/start";

const MESSAGES = selectKeyMessages("es");

describe("startFromHome", () => {
  test("saves the key and asks to start in the same call", () => {
    const storage = createFakeKeyStorage();
    const store = createKeyStore(storage);
    const preparedLaunches: string[] = [];
    const result = startFromHome({
      store,
      provider: "gemini",
      apiKey: null,
      isChangingKey: false,
      draftKey: "AIzaFakeKey",
      shouldRemember: true,
      messages: MESSAGES,
      prepare: () => {
        preparedLaunches.push("ready");

        return "launch";
      },
    });

    expect(result).toEqual({ isStarted: true, launch: "launch" });
    expect(store.getKey("gemini")).toBe("AIzaFakeKey");
    expect(storage.storedValues.get(KEY_STORAGE_NAMES.gemini)).toBe("AIzaFakeKey");
    expect(preparedLaunches).toEqual(["ready"]);
  });

  test("rejects a bad key without preparing anything", () => {
    const store = createKeyStore();
    let prepareCount = 0;
    const result = startFromHome({
      store,
      provider: "openai",
      apiKey: null,
      isChangingKey: false,
      draftKey: "sk-fake key",
      shouldRemember: false,
      messages: MESSAGES,
      prepare: () => {
        prepareCount += 1;

        return "launch";
      },
    });

    expect(result).toEqual({
      isStarted: false,
      errorMessage: "La clave no puede tener espacios.",
    });
    expect(prepareCount).toBe(0);
    expect(store.getKey("openai")).toBeNull();
  });

  test("starts with a held key without touching the field or storage", () => {
    const store = createKeyStore();
    store.saveKey({ provider: "gemini", apiKey: "AIzaHeld", shouldRemember: false });
    const result = startFromHome({
      store,
      provider: "gemini",
      apiKey: "AIzaHeld",
      isChangingKey: false,
      draftKey: "",
      shouldRemember: false,
      messages: MESSAGES,
      prepare: () => "launch",
    });

    expect(result).toEqual({ isStarted: true, launch: "launch" });
    expect(store.getKey("gemini")).toBe("AIzaHeld");
  });

  test("asks for a new key when changing one", () => {
    const store = createKeyStore();
    store.saveKey({ provider: "gemini", apiKey: "AIzaHeld", shouldRemember: false });
    let prepareCount = 0;
    const result = startFromHome({
      store,
      provider: "gemini",
      apiKey: "AIzaHeld",
      isChangingKey: true,
      draftKey: "",
      shouldRemember: false,
      messages: MESSAGES,
      prepare: () => {
        prepareCount += 1;

        return "launch";
      },
    });

    expect(result).toEqual({ isStarted: false, errorMessage: "Pegá tu clave." });
    expect(prepareCount).toBe(0);
  });
});
