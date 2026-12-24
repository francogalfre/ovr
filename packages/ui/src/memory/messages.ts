import type { MemoryLanguageMessages } from "@ovr/ui/memory/schema";
import { detectLanguage } from "@ovr/copilot/preference/language";
import type { LanguageChoice } from "@ovr/copilot/preference/schema";

const MESSAGES = {
  es: {
    title: "Memoria",
    summary:
      "Memoria, si la activás, guarda tu perfil, datos y tarea en este dispositivo y se los pasa al proveedor al conversar.",
    remember: "Recordar en este dispositivo",
    kept: "Guarda tu nivel, mano hábil, unidades, hasta 20 datos y la tarea en curso en este dispositivo. El proveedor los recibe al conversar. Apagarlo lo borra.",
    failed: "No pude guardar en este dispositivo.",
    eraseFailed: "No pude borrar lo guardado. No se borró nada más. Se reintenta al abrir la app.",
    unread: "No pude leer lo guardado en este dispositivo. Para reintentar, activá la opción.",
    erasing: "Borrando…",
    confirmHint: "Tocá de nuevo para borrar todo.",
    profile: "Perfil",
    facts: "Datos",
    task: "Tarea en curso",
    nothing: "Nada todavía.",
    level: "Nivel",
    hand: "Mano hábil",
    units: "Unidades",
    values: {
      beginner: "Principiante",
      intermediate: "Intermedio",
      advanced: "Avanzado",
      left: "Izquierda",
      right: "Derecha",
      metric: "Métricas",
      imperial: "Imperiales",
    },
    step: (step: number, count: number) => `Paso ${step} de ${count}`,
    remove: "Borrar",
    erase: "Borrar todo",
    confirm: "Confirmar y borrar todo",
    erased: "Borra la memoria, las claves y las preferencias.",
    close: "Cerrar",
  },
  en: {
    title: "Memory",
    summary:
      "Memory, if you turn it on, keeps your profile, facts and task on this device and shares them with the provider when you talk.",
    remember: "Remember on this device",
    kept: "Keeps your level, dominant hand, units, up to 20 facts and the task in progress on this device. The provider receives them when you talk. Turning it off deletes it.",
    failed: "I couldn't save on this device.",
    eraseFailed:
      "I couldn't delete what was stored. Nothing else was deleted. It is retried at the next start.",
    unread: "I couldn't read what was stored on this device. Turn the option on to try again.",
    erasing: "Deleting…",
    confirmHint: "Press again to delete everything.",
    profile: "Profile",
    facts: "Facts",
    task: "Task in progress",
    nothing: "Nothing yet.",
    level: "Level",
    hand: "Dominant hand",
    units: "Units",
    values: {
      beginner: "Beginner",
      intermediate: "Intermediate",
      advanced: "Advanced",
      left: "Left",
      right: "Right",
      metric: "Metric",
      imperial: "Imperial",
    },
    step: (step: number, count: number) => `Step ${step} of ${count}`,
    remove: "Delete",
    erase: "Delete everything",
    confirm: "Confirm and delete everything",
    erased: "Deletes memory, keys and preferences.",
    close: "Close",
  },
} as const satisfies Record<LanguageChoice, MemoryLanguageMessages>;

export function selectMemoryMessages(language: string): MemoryLanguageMessages {
  return MESSAGES[detectLanguage(language)];
}
