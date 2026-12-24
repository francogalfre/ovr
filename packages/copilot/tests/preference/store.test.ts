import { describe, expect, test } from "bun:test";

import { buildLanguageTag, detectLanguage } from "@ovr/copilot/preference/language";
import { createPreferenceStore } from "@ovr/copilot/preference/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";

describe("createPreferenceStore", () => {
  test("starts with Gemini and the browser language", () => {
    const store = createPreferenceStore({ storage: null, browserLanguage: "es-AR" });

    expect(store.getProvider()).toBe("gemini");
    expect(store.getLanguage()).toBe("es");
  });

  test("remembers the provider and the language", () => {
    const storage = createFakeKeyStorage();
    const first = createPreferenceStore({ storage, browserLanguage: "es-AR" });
    let notificationCount = 0;
    first.subscribe(() => {
      notificationCount += 1;
    });

    first.saveProvider("openai");
    first.saveLanguage("en");
    const second = createPreferenceStore({ storage, browserLanguage: "es-AR" });

    expect(notificationCount).toBe(2);
    expect(second.getProvider()).toBe("openai");
    expect(second.getLanguage()).toBe("en");
  });

  test("ignores stored values it does not know", () => {
    const storage = createFakeKeyStorage({ "ovr.provider": "other", "ovr.language": "fr" });
    const store = createPreferenceStore({ storage, browserLanguage: "en-GB" });

    expect(store.getProvider()).toBe("gemini");
    expect(store.getLanguage()).toBe("en");
  });

  test("keeps working when storage fails", () => {
    const storage = createFakeKeyStorage();
    storage.shouldFailOnRead = true;
    storage.shouldFailOnWrite = true;
    const store = createPreferenceStore({ storage, browserLanguage: "en-US" });

    store.saveProvider("openai");

    expect(store.getProvider()).toBe("openai");
  });
});

describe("language", () => {
  test("defaults to English for any browser that is not Spanish", () => {
    expect(detectLanguage("fr-FR")).toBe("en");
    expect(detectLanguage("es-419")).toBe("es");
  });

  test("keeps the regional variety of the chosen language", () => {
    expect(buildLanguageTag("es", "es-AR")).toBe("es-AR");
    expect(buildLanguageTag("en", "es-AR")).toBe("en");
  });
});
