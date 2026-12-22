import type { Guide, GuidePart, GuideStep, GuideStepError } from "@ovr/contracts/guide/schema";

export function withoutField<Entity, Field extends keyof Entity>(
  entity: Entity,
  field: Field,
): Partial<Entity> {
  const copy: Partial<Entity> = { ...entity };
  delete copy[field];

  return copy;
}

export function createValidPart(): GuidePart {
  return {
    id: "asiento",
    label: "asiento",
    count: 1,
  };
}

export function createValidError(): GuideStepError {
  return {
    id: "flojo",
    looksLike: "El asiento se mueve",
    say: "Apretá los tornillos de nuevo",
  };
}

export function createValidStep(): GuideStep {
  return {
    id: "unir",
    say: "Atornillá el asiento a la base",
    parts: ["asiento", "tornillo"],
    success: "El asiento queda firme sobre la base",
    errors: [createValidError()],
  };
}

export function createValidGuide(): Guide {
  return {
    id: "silla",
    version: 1,
    title: "Armar una silla",
    language: "es",
    category: "assembly",
    parts: [createValidPart(), { id: "tornillo", label: "tornillo", count: 4 }],
    steps: [createValidStep()],
  };
}
