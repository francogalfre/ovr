import type { DebugMessages } from "@ovr/ui/debug/schema";

const SPANISH_MESSAGES = {
  exportLabel: "Exportar logs",
  copyLabel: "Copiar logs",
  exported: "Logs exportados.",
  copied: "Logs copiados.",
  failed: "No se pudieron compartir los logs.",
} as const satisfies DebugMessages;

const ENGLISH_MESSAGES = {
  exportLabel: "Export logs",
  copyLabel: "Copy logs",
  exported: "Logs exported.",
  copied: "Logs copied.",
  failed: "Could not share the logs.",
} as const satisfies DebugMessages;

export function selectDebugMessages(language: string): DebugMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
