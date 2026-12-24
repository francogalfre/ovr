const SPANISH_MESSAGE = "Sin conexión. Ovr necesita internet.";

const ENGLISH_MESSAGE = "Offline. Ovr needs internet.";

export function selectOfflineMessage(language: string): string {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGE : SPANISH_MESSAGE;
}
