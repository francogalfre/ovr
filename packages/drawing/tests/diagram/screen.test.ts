import { describe, expect, test } from "bun:test";

import type { Diagram } from "@ovr/contracts/diagram/schema";

import { layoutDiagramOnScreen } from "@ovr/drawing/diagram/screen";

import { DIAGRAMS, fakeMeasure } from "@ovr/drawing/tests/diagram/fixtures";

const DIAGRAM: Diagram = {
  placement: "right",
  nodes: [
    { id: "question", label: "Consulta", detail: "Lo que pregunta el usuario" },
    { id: "store", label: "Base vectorial", detail: "Guarda los documentos" },
    { id: "agent", label: "Agente", detail: "Responde con el contexto" },
  ],
  links: [
    { from: "question", to: "store", label: "busca" },
    { from: "store", to: "agent" },
  ],
};

describe("layoutDiagramOnScreen", () => {
  test("keeps the diagram on the side the user points at", () => {
    const screenSize = { width: 1280, height: 720 };

    const { nodes, style } = layoutDiagramOnScreen(DIAGRAM, { screenSize, measure: fakeMeasure });

    expect(nodes.every((node) => node.box.x >= screenSize.width / 2)).toBe(true);
    expect(style.hasDetails).toBe(true);
  });

  test("uses the whole screen when the side is too narrow to explain each box", () => {
    const screenSize = { width: 390, height: 844 };
    const diagram: Diagram = { ...DIAGRAMS["a chain of six"], placement: "right" };

    const { nodes, style } = layoutDiagramOnScreen(diagram, { screenSize, measure: fakeMeasure });

    expect(style.hasDetails).toBe(true);
    expect(nodes.some((node) => node.box.x < screenSize.width / 2)).toBe(true);
  });
});
