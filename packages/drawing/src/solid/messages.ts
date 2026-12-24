import type { NoticeMessages } from "@ovr/drawing/solid/schema";

const SPANISH_MESSAGES = {
  unshown: "No pude mostrar",
  retry: "Pedímelo de nuevo.",
  rateLimit: "Se alcanzó el límite de pedidos, probá en un rato.",
  noSurface: "No encontré una superficie. Apuntá a una mesa o al piso y pedímelo de nuevo.",
} as const satisfies NoticeMessages;

const ENGLISH_MESSAGES = {
  unshown: "I could not show",
  retry: "Ask me again.",
  rateLimit: "The request limit was reached, try again in a moment.",
  noSurface: "I could not find a surface. Point at a table or the floor and ask again.",
} as const satisfies NoticeMessages;

export function selectNoticeMessages(language: string): NoticeMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
