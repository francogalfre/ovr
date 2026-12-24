import { detectLanguage } from "@/preference/language";
import type { RoomControls } from "@/room/schema/state";

const MESSAGES = {
  es: {
    enter: "Dejar las cosas en la sala",
    leave: "Salir del modo sala",
    loading: "Cargando el modo sala.",
    searching: "Mové el teléfono despacio hasta que encuentre una superficie.",
    ready: "",
    lost: "Perdí la posición. Mové el teléfono despacio.",
    off: "",
    denied: "Sin permiso de movimiento no hay modo sala. Recargá la página y aceptalo.",
    failed: "El modo sala no pudo iniciar.",
    interrupted: "El modo sala se cerró porque la cámara se interrumpió.",
  },
  en: {
    enter: "Keep things in the room",
    leave: "Leave room mode",
    loading: "Loading room mode.",
    searching: "Move your phone slowly until it finds a surface.",
    ready: "",
    lost: "I lost my place. Move your phone slowly.",
    off: "",
    denied: "Room mode needs motion access. Reload the page and allow it.",
    failed: "Room mode could not start.",
    interrupted: "Room mode closed because the camera was interrupted.",
  },
} as const;

export function selectRoomMessage({ status, failure }: RoomControls, language: string): string {
  return MESSAGES[detectLanguage(language)][failure ?? status];
}

export function selectRoomLabel({ isOn }: RoomControls, language: string): string {
  return MESSAGES[detectLanguage(language)][isOn ? "leave" : "enter"];
}
