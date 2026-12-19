import type { SessionState } from "@/session/machine";

type SessionMessages = {
  microphone: Record<SessionState, string>;
  state: Record<SessionState, string>;
  camera: {
    enabled: string;
    disabled: string;
    unavailable: string;
  };
  connectionError: string;
  microphoneError: string;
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
    connecting: "Conectando con Gemini.",
    listening: "Te escucho.",
    speaking: "Gemini está hablando.",
    error: "Revisá la conexión e intentá de nuevo.",
  },
  camera: {
    enabled: "Dejar de compartir cámara",
    disabled: "Compartir cámara",
    unavailable: "Cámara no disponible",
  },
  connectionError: "No pude conectar. Revisá tu clave y conexión.",
  microphoneError: "Permití el acceso al micrófono e intentá de nuevo.",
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
    connecting: "Connecting to Gemini.",
    listening: "I'm listening.",
    speaking: "Gemini is speaking.",
    error: "Check the connection and try again.",
  },
  camera: {
    enabled: "Stop sharing camera",
    disabled: "Share camera",
    unavailable: "Camera unavailable",
  },
  connectionError: "Couldn't connect. Check your key and connection.",
  microphoneError: "Allow microphone access and try again.",
} as const satisfies SessionMessages;

export function selectSessionMessages(language: string): SessionMessages {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_MESSAGES : SPANISH_MESSAGES;
}
