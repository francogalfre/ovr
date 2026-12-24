import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { DebugLogs } from "@ovr/copilot/debug/schema";
import { createKeyStore } from "@ovr/copilot/key/store";
import { createMemoryHarness } from "@ovr/copilot/tests/memory/fakes";

import { OptionsDialog } from "@/application/options/dialog";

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

const ENABLED_LOGS: DebugLogs = {
  ...DISABLED_LOGS,
  isEnabled: true,
};

function renderOptions(overrides: {
  store?: ReturnType<typeof createKeyStore>;
  language?: string;
  logs?: DebugLogs;
  provider?: "gemini" | "openai";
}): string {
  return renderToStaticMarkup(
    createElement(OptionsDialog, {
      store: overrides.store ?? createKeyStore(),
      memory,
      logs: overrides.logs ?? DISABLED_LOGS,
      language: overrides.language ?? "es-AR",
      provider: overrides.provider ?? "gemini",
      onLanguageChange: NOOP,
      onClose: NOOP,
    }),
  );
}

describe("OptionsDialog", () => {
  test("shows language, the full data and cost notice for both providers, memory and feedback", () => {
    const markup = renderOptions({});

    expect(markup).toContain("<dialog");
    expect(markup).toContain('aria-labelledby="options-title"');
    expect(markup).toContain("Opciones");
    expect(markup).toContain("Cerrar");
    expect(markup).toContain("Idioma");
    expect(markup).toContain("Español");
    expect(markup).toContain("English");
    expect(markup).toContain("<details");
    expect(markup).toContain("Datos y costos");
    expect(markup).toContain("van directo a Google");
    expect(markup).toContain("puede revisarlos una persona");
    expect(markup).toContain("mayor de 18");
    expect(markup).toContain("cupo diario chico");
    expect(markup).toContain("van directo a OpenAI");
    expect(markup).toContain("30 días o más");
    expect(markup).toContain("se cobra por minuto");
    expect(markup).toContain("límite de gasto");
    expect(markup).toContain("Memoria");
    expect(markup).toContain("Enviar comentarios");
    expect(markup).toContain("template=feedback.yml");
    expect(markup).toContain("XR Engine by Niantic Spatial, © 2026");
    expect(markup).toContain('href="/room/1.0.0/LICENSE.txt"');
    expect(markup).not.toContain("Olvidar claves");
    expect(markup).not.toContain("Exportar logs");
  });

  test("shows the English notice and the forget row only when a key exists", () => {
    const store = createKeyStore();
    store.saveKey({ provider: "openai", apiKey: "sk-fake-0000", shouldRemember: false });
    const markup = renderOptions({ store, language: "en-US", provider: "openai" });

    expect(markup).toContain("Options");
    expect(markup).toContain("Data and costs");
    expect(markup).toContain("go straight to Google");
    expect(markup).toContain("go straight to OpenAI");
    expect(markup).toContain("30 days or more");
    expect(markup).toContain("spending limit");
    expect(markup).toContain("Memory");
    expect(markup).toContain("Send feedback");
    expect(markup).toContain("Forget keys");
  });

  test("keeps diagnostics export behind the debug flag", () => {
    const markup = renderOptions({ logs: ENABLED_LOGS });

    expect(markup).toContain("Exportar logs");
    expect(markup).toContain("Copiar logs");
  });
});
