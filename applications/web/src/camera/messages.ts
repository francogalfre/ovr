import type { CameraStatus } from "@/camera/schema";

type CameraMessages = Record<CameraStatus | "switchFailed" | "interrupted", string>;

const SPANISH_MESSAGES = {
  starting: "Iniciando la cámara.",
  live: "",
  denied: "No se pudo acceder a la cámara. Podés hablar usando solo el micrófono.",
  failed: "La cámara no inició. Podés hablar usando solo el micrófono.",
  missing: "No encontré una cámara. Podés hablar usando solo el micrófono.",
  insecure: "La cámara solo funciona en https. Abrí la página en Safari o Chrome.",
  switchFailed: "No pude cambiar de cámara. Sigo con la anterior.",
  interrupted: "La cámara se interrumpió. Sigo cuando vuelva.",
} as const satisfies CameraMessages;

const ENGLISH_MESSAGES = {
  starting: "Starting camera.",
  live: "",
  denied: "Camera access failed. You can still talk using only the microphone.",
  failed: "Camera did not start. You can still talk using only the microphone.",
  missing: "No camera found. You can still talk using only the microphone.",
  insecure: "The camera only works over https. Open the page in Safari or Chrome.",
  switchFailed: "Couldn't switch cameras. Still using the previous one.",
  interrupted: "The camera was interrupted. I will continue when it is back.",
} as const satisfies CameraMessages;

export function selectCameraMessage(status: keyof CameraMessages, language: string): string {
  const messages = language.trim().toLowerCase().startsWith("en")
    ? ENGLISH_MESSAGES
    : SPANISH_MESSAGES;

  return messages[status];
}
