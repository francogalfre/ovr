import { describe, expect, test } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { DebugExport } from "@ovr/ui/debug/export";
import type { DebugLogs } from "@ovr/copilot/debug/schema";

function createFakeLogs(isEnabled: boolean): DebugLogs {
  return {
    isEnabled,
    logger: () => {
      throw new Error("not used in render");
    },
    addSecret() {},
    getRecords: () => [],
    clear() {},
    exportText: () => "",
  };
}

describe("DebugExport", () => {
  test("is hidden when local debug is disabled", () => {
    const markup = renderToStaticMarkup(
      createElement(DebugExport, { logs: createFakeLogs(false), language: "es-AR" }),
    );

    expect(markup).toBe("");
  });

  test("shows compact export and copy options when debug is enabled", () => {
    const markup = renderToStaticMarkup(
      createElement(DebugExport, { logs: createFakeLogs(true), language: "es-AR" }),
    );

    expect(markup).toContain("Exportar logs");
    expect(markup).toContain("Copiar logs");
    expect(markup).toContain('type="button"');
  });

  test("follows the interface language", () => {
    const markup = renderToStaticMarkup(
      createElement(DebugExport, { logs: createFakeLogs(true), language: "en-US" }),
    );

    expect(markup).toContain("Export logs");
    expect(markup).toContain("Copy logs");
  });
});
