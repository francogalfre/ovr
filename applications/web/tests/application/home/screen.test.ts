import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { DebugLogs } from "@ovr/copilot/debug/schema";
import { createKeyStore } from "@ovr/copilot/key/store";
import { createFakeKeyStorage } from "@ovr/copilot/tests/key/fakes";
import { createMemoryHarness } from "@ovr/copilot/tests/memory/fakes";

import { HomeScreen } from "@/application/home/screen";

const NOOP = () => undefined;
const memory = createMemoryHarness().ports;

const DISABLED_LOGS: DebugLogs = {
  isEnabled: false,
  logger: () => {
    throw new Error("not used in render");
  },
  addSecret() {},
  getRecords: () => [],
  clear() {},
  exportText: () => "",
};

function renderHome(overrides: {
  store?: ReturnType<typeof createKeyStore>;
  language?: string;
  provider?: "gemini" | "openai";
}): string {
  return renderToStaticMarkup(
    createElement(HomeScreen, {
      store: overrides.store ?? createKeyStore(),
      memory,
      logs: DISABLED_LOGS,
      language: overrides.language ?? "es-AR",
      provider: overrides.provider ?? "gemini",
      onProviderChange: NOOP,
      onLanguageChange: NOOP,
      onStarted: NOOP,
    }),
  );
}

describe("HomeScreen", () => {
  test("shows the minimal Spanish home with logo, tagline, provider pill, key field and catch line", () => {
    const markup = renderHome({});

    expect(markup).toContain('src="/logo.webp"');
    expect(markup).toContain('alt=""');
    expect(markup).toContain(">Ovr</h1>");
    expect(markup).toContain("Apuntá la cámara y preguntá. Ovr te dibuja qué hacer.");
    expect(markup).toContain(">Gemini</span>");
    expect(markup).toContain(">GPT</span>");
    expect(markup).toContain('value="openai"');
    expect(markup).toContain('placeholder="Pegá tu clave de Gemini"');
    expect(markup).toContain('href="https://aistudio.google.com/apikey"');
    expect(markup).toContain("Conseguir una clave de Gemini");
    expect(markup).not.toContain("underline");
    expect(markup).toContain("Empezar");
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain("Gratis: Google puede usar lo que enviás. +18.");
    expect(markup).toContain(">Más</span>");
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).not.toContain("Recordar en este dispositivo");
    expect(markup).not.toContain('name="language"');
    expect(markup).not.toContain("Ajustes");
  });

  test("shows the English copy and the OpenAI key link", () => {
    const markup = renderHome({ language: "en-US", provider: "openai" });

    expect(markup).toContain("Point your camera and ask. Ovr draws what to do.");
    expect(markup).toContain('placeholder="Paste your OpenAI key"');
    expect(markup).toContain('href="https://platform.openai.com/api-keys"');
    expect(markup).toContain("Get an OpenAI key");
    expect(markup).toContain("Start");
    expect(markup).toContain("OpenAI charges you per minute.");
    expect(markup).toContain(">More</span>");
  });

  test("shows Start and Change key instead of the field when a key is held", () => {
    const store = createKeyStore();
    store.saveKey({ provider: "gemini", apiKey: "AIzaHeld", shouldRemember: false });
    const markup = renderHome({ store });

    expect(markup).toContain("Empezar");
    expect(markup).toContain("Cambiar clave");
    expect(markup).not.toContain('name="apiKey"');
    expect(markup).not.toContain("https://aistudio.google.com/apikey");
    expect(markup).toContain('aria-disabled="false"');
  });

  test("shows Start and Change key when the key was remembered on the device", () => {
    const storage = createFakeKeyStorage();
    const sender = createKeyStore(storage);
    sender.saveKey({ provider: "gemini", apiKey: "AIzaRemembered", shouldRemember: true });
    const reloaded = createKeyStore(storage);
    const markup = renderHome({ store: reloaded });

    expect(markup).toContain("Cambiar clave");
    expect(markup).not.toContain('name="apiKey"');
  });
});
