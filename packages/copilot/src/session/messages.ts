import type { SessionFailure } from "@ovr/copilot/session/schema";

type SessionMessages = {
  camera: {
    switch: string;
  };
  mute: {
    mute: string;
    unmute: string;
  };
  close: string;
  connecting: string;
  sending: string;
  resume: string;
  retry: string;
  failures: Record<SessionFailure, string>;
};

const SPANISH_MESSAGES = {
  camera: {
    switch: "Cambiar de cámara",
  },
  mute: {
    mute: "Silenciar micrófono",
    unmute: "Activar micrófono",
  },
  close: "Cerrar conversación",
  connecting: "Conectando.",
  sending: "Ovr está recibiendo audio o video.",
  resume: "Reanudar cámara",
  retry: "Reintentar",
  failures: {
    dropped: "Se cortó la conversación.",
    invalidKey: "La clave no es válida. Olvidala y pegá una nueva.",
    noModelAccess: "Tu clave no tiene acceso al modelo. Revisá tu cuenta o cambiá de proveedor.",
    limit: "Sin cupo o sin crédito. Esperá un momento o revisá tu plan.",
    dailyQuota:
      "Se acabó el cupo de hoy de Gemini. Se renueva a la medianoche del Pacífico. Mientras, usá OpenAI.",
    noCredit: "Sin crédito o sin límite de gasto. Revisá tu cuenta o cambiá de proveedor.",
    unreachable:
      "OpenAI no aceptó la conexión. Suele ser la clave mal copiada o revocada. Revisá también internet.",
    expired: "La conversación llegó a su tiempo máximo. Tocá Reintentar.",
    rejectedSetup: "OpenAI no aceptó la configuración de dibujo. Cambiá a Gemini.",
    microphoneDenied: "Permití el acceso al micrófono e intentá de nuevo.",
    microphoneMissing: "No encontré un micrófono. Conectá uno e intentá de nuevo.",
    insecure: "El micrófono solo funciona en https. Abrí la página en Safari o Chrome.",
    generic: "No pude conectar. Revisá tu clave, tu saldo y tu conexión.",
  },
} as const satisfies SessionMessages;

const ENGLISH_MESSAGES = {
  camera: {
    switch: "Switch camera",
  },
  mute: {
    mute: "Mute microphone",
    unmute: "Unmute microphone",
  },
  close: "Close conversation",
  connecting: "Connecting.",
  sending: "Ovr is receiving audio or video.",
  resume: "Resume camera",
  retry: "Try again",
  failures: {
    dropped: "The conversation dropped.",
    invalidKey: "The key is not valid. Forget it and paste a new one.",
    noModelAccess: "Your key has no access to the model. Check your account or switch provider.",
    limit: "Rate limit or no credit left. Wait a moment or check your plan.",
    dailyQuota:
      "Today's Gemini quota is used up. It resets at midnight Pacific time. Meanwhile, use OpenAI.",
    noCredit: "No credit or spend limit left. Check your account or switch provider.",
    unreachable:
      "OpenAI refused the connection. Usually the key is wrong or revoked. Check your internet too.",
    expired: "The conversation reached its time limit. Tap Try again.",
    rejectedSetup: "OpenAI did not accept the drawing setup. Switch to Gemini.",
    microphoneDenied: "Allow microphone access and try again.",
    microphoneMissing: "No microphone found. Connect one and try again.",
    insecure: "The microphone only works over https. Open the page in Safari or Chrome.",
    generic: "Couldn't connect. Check your key, your credit and your connection.",
  },
} as const satisfies SessionMessages;

export function selectSessionMessages(language: string): SessionMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
