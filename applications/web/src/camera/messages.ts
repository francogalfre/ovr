import type { CameraStatus } from "@/camera/schema";

type CameraMessages = Record<CameraStatus, string>;

const SPANISH_MESSAGES = {
  starting: "Iniciando la cámara.",
  live: "",
  denied: "No se pudo acceder a la cámara. Podés hablar usando solo el micrófono.",
  failed: "La cámara no inició. Podés hablar usando solo el micrófono.",
} as const satisfies CameraMessages;

const ENGLISH_MESSAGES = {
  starting: "Starting camera.",
  live: "",
  denied: "Camera access failed. You can still talk using only the microphone.",
  failed: "Camera did not start. You can still talk using only the microphone.",
} as const satisfies CameraMessages;

export function selectCameraMessage(status: CameraStatus, language: string): string {
  const messages = language.trim().toLowerCase().startsWith("en")
    ? ENGLISH_MESSAGES
    : SPANISH_MESSAGES;

  return messages[status];
}
