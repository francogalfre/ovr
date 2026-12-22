import type { Task, TaskStep } from "@ovr/contracts/guide/task";

export function createTestSteps(): [TaskStep, TaskStep] {
  return [
    {
      say: "Atornillá el asiento a la base",
      success: "El asiento queda firme sobre la base",
      draw: [{ name: "asiento" }, { name: "tornillo", emoji: "🔩" }],
      errors: [
        { id: "flojo", looksLike: "El asiento se mueve", say: "Apretá los tornillos de nuevo" },
      ],
    },
    { say: "Apoyá la silla en el piso", draw: [], errors: [] },
  ];
}

export function createTestTask(): Task {
  return { title: "Armar una silla", items: ["asiento", "tornillo"], steps: createTestSteps() };
}
