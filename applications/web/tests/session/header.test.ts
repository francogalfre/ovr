import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { createKeyStore } from "@/key/store";
import { SessionHeader } from "@/session/header";

import { createMemoryHarness } from "@tests/memory/fakes";

const DISABLED_LOGS = {
  isEnabled: false,
  logger: () => {
    throw new Error("not used in render");
  },
  addSecret() {},
  getRecords: () => [],
  clear() {},
  exportText: () => "",
};

describe("SessionHeader", () => {
  test("offers the provider and language controls with the current choice checked", () => {
    const markup = renderToStaticMarkup(
      createElement(SessionHeader, {
        provider: "openai",
        language: "en-US",
        keyStore: createKeyStore(),
        logs: DISABLED_LOGS,
        memory: createMemoryHarness().ports,
        hasRoomMode: false,
        onProviderChange: () => {},
        onLanguageChange: () => {},
      }),
    );

    expect(markup).toContain("Provider</legend>");
    expect(markup).toContain("Language</legend>");
    expect(markup).toContain('checked="" value="openai"');
    expect(markup).toContain('checked="" value="en"');
    expect(markup).toContain("Español");
    expect(markup).toContain("Memory");
    expect(markup).toContain("Send feedback");
  });
});
