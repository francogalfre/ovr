import type { SessionState } from "@/session/machine";
import type { SessionFailure } from "@/session/schema";

type SessionMessages = {
  microphone: Record<SessionState, string>;
  state: Record<SessionState, string>;
  camera: {
    enabled: string;
    disabled: string;
    unavailable: string;
    paused: string;
    switch: string;
  };
  mute: {
    mute: string;
    unmute: string;
    notice: string;
  };
  settings: string;
  failures: Record<SessionFailure, string>;
};

const SPANISH_MESSAGES = {
  microphone: {
    idle: "Iniciar conversación",
    connecting: "Cancelar conexión",
    listening: "Terminar conversación",
    speaking: "Terminar conversación",
    error: "Intentar de nuevo",
  },
  state: {
    idle: "Tocá el micrófono para hablar.",
    connecting: "Conectando.",
    listening: "Te escucho.",
    speaking: "Ovr está hablando.",
    error: "Revisá la conexión e intentá de nuevo.",
  },
  camera: {
    enabled: "Dejar de compartir cámara",
    disabled: "Compartir cámara",
    unavailable: "Cámara no disponible",
    paused: "Dejé de mirar. Tocá la cámara para seguir.",
    switch: "Cambiar de cámara",
  },
  mute: {
    mute: "Silenciar micrófono",
    unmute: "Activar micrófono",
    notice: "Micrófono en silencio. El proveedor puede seguir cobrando la sesión.",
  },
  settings: "Ajustes",
  failures: {
    invalidKey: "La clave no es válida. Olvidala y pegá una nueva.",
    noModelAccess: "Tu clave no tiene acceso al modelo. Revisá tu cuenta o cambiá de proveedor.",
    limit: "Sin cupo o sin crédito. Esperá un momento o revisá tu plan.",
    microphoneDenied: "Permití el acceso al micrófono e intentá de nuevo.",
    microphoneMissing: "No encontré un micrófono. Conectá uno e intentá de nuevo.",
    insecure: "El micrófono solo funciona en https. Abrí la página en Safari o Chrome.",
    generic: "No pude conectar. Revisá tu clave, tu saldo y tu conexión.",
  },
} as const satisfies SessionMessages;

const ENGLISH_MESSAGES = {
  microphone: {
    idle: "Start conversation",
    connecting: "Cancel connection",
    listening: "End conversation",
    speaking: "End conversation",
    error: "Try again",
  },
  state: {
    idle: "Tap the microphone to talk.",
    connecting: "Connecting.",
    listening: "I'm listening.",
    speaking: "Ovr is speaking.",
    error: "Check the connection and try again.",
  },
  camera: {
    enabled: "Stop sharing camera",
    disabled: "Share camera",
    unavailable: "Camera unavailable",
    paused: "I stopped looking. Tap the camera to resume.",
    switch: "Switch camera",
  },
  mute: {
    mute: "Mute microphone",
    unmute: "Unmute microphone",
    notice: "Microphone muted. The provider may still bill the session.",
  },
  settings: "Settings",
  failures: {
    invalidKey: "The key is not valid. Forget it and paste a new one.",
    noModelAccess: "Your key has no access to the model. Check your account or switch provider.",
    limit: "Rate limit or no credit left. Wait a moment or check your plan.",
    microphoneDenied: "Allow microphone access and try again.",
    microphoneMissing: "No microphone found. Connect one and try again.",
    insecure: "The microphone only works over https. Open the page in Safari or Chrome.",
    generic: "Couldn't connect. Check your key, your credit and your connection.",
  },
} as const satisfies SessionMessages;

export function selectSessionMessages(language: string): SessionMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
