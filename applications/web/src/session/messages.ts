import type { SessionState } from "@/session/machine";
import type { SessionFailure } from "@/session/schema";

type SessionMessages = {
  microphone: Record<SessionState, string>;
  state: Record<SessionState, string>;
  camera: {
    enabled: string;
    disabled: string;
    unavailable: string;
  };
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
  },
  failures: {
    invalidKey: "La clave no es válida. Olvidala y pegá una nueva.",
    noModelAccess: "Tu clave no tiene acceso al modelo. Revisá tu cuenta o cambiá de proveedor.",
    limit: "Sin cupo o sin crédito. Esperá un momento o revisá tu plan.",
    microphoneDenied: "Permití el acceso al micrófono e intentá de nuevo.",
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
  },
  failures: {
    invalidKey: "The key is not valid. Forget it and paste a new one.",
    noModelAccess: "Your key has no access to the model. Check your account or switch provider.",
    limit: "Rate limit or no credit left. Wait a moment or check your plan.",
    microphoneDenied: "Allow microphone access and try again.",
    generic: "Couldn't connect. Check your key, your credit and your connection.",
  },
} as const satisfies SessionMessages;

export function selectSessionMessages(language: string): SessionMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
