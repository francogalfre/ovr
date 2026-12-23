type NoticeMessages = {
  unshown: string;
  retry: string;
  rateLimit: string;
};

const SPANISH_MESSAGES = {
  unshown: "No pude mostrar",
  retry: "Pedímelo de nuevo.",
  rateLimit: "Se alcanzó el límite de pedidos, probá en un rato.",
} as const satisfies NoticeMessages;

const ENGLISH_MESSAGES = {
  unshown: "I could not show",
  retry: "Ask me again.",
  rateLimit: "The request limit was reached, try again in a moment.",
} as const satisfies NoticeMessages;

export function selectNoticeMessages(language: string): NoticeMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
