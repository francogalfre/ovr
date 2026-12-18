import type { Guide, GuideStep } from "@ovr/contracts/guide/schema";

export function createTestSteps(): [GuideStep, GuideStep] {
  return [
    {
      id: "unir",
      say: "Atornillá el asiento a la base",
      parts: ["asiento", "tornillo"],
      success: "El asiento queda firme sobre la base",
      errors: [
        {
          id: "flojo",
          looksLike: "El asiento se mueve",
          say: "Apretá los tornillos de nuevo",
        },
      ],
    },
    {
      id: "apoyar",
      say: "Apoyá la silla en el piso",
      parts: ["asiento"],
      success: "La silla queda estable en el piso",
      errors: [],
    },
  ];
}

export function createTestGuide(): Guide {
  return {
    id: "silla",
    version: 1,
    title: "Armar una silla",
    language: "es",
    parts: [
      { id: "asiento", label: "asiento", count: 1 },
      { id: "tornillo", label: "tornillo", count: 4 },
    ],
    steps: createTestSteps(),
  };
}
