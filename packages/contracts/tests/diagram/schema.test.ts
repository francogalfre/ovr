import { describe, expect, test } from "bun:test";

import { DiagramArgumentsSchema } from "@ovr/contracts/diagram/schema";

describe("DiagramArgumentsSchema", () => {
  test("truncates long texts instead of rejecting them", () => {
    const { diagram } = DiagramArgumentsSchema.parse({
      title: "t".repeat(80),
      nodes: [
        { id: "a", label: "l".repeat(60), detail: "d".repeat(90) },
        { id: "b", label: "Modelo" },
      ],
      links: [{ from: "a", to: "b", label: "e".repeat(40) }],
    });

    expect(diagram.title).toHaveLength(40);
    expect(diagram.nodes[0]?.label).toHaveLength(24);
    expect(diagram.nodes[0]?.detail).toHaveLength(40);
    expect(diagram.links[0]?.label).toHaveLength(18);
  });

  test("uses the label as id and resolves links by id or label", () => {
    const { diagram } = DiagramArgumentsSchema.parse({
      nodes: ["Usuario", { label: "Buscador" }, { id: 3, label: "Modelo" }],
      links: [
        { from: "usuario", to: "Buscador" },
        { from: "Buscador", to: 3 },
      ],
    });

    expect(diagram.links).toEqual([
      { from: "Usuario", to: "Buscador", label: undefined },
      { from: "Buscador", to: "3", label: undefined },
    ]);
  });

  test("drops duplicate ids, unknown ids, self links and extra boxes", () => {
    const nodes = Array.from({ length: 10 }, (_, index) => ({
      id: `n${index}`,
      label: `Node ${index}`,
    }));

    const parsed = DiagramArgumentsSchema.parse({
      nodes: [{ id: "n0", label: "Node 0" }, ...nodes],
      links: [
        { from: "n0", to: "n0" },
        { from: "n0", to: "ghost" },
        { from: "n0", to: "n1" },
        { from: "n0", to: "n1" },
        { from: "n0", to: "n9" },
        "nonsense",
      ],
    });

    expect(parsed.diagram.nodes).toHaveLength(8);
    expect(parsed.droppedNodes).toEqual(["Node 8", "Node 9"]);
    expect(parsed.diagram.links).toHaveLength(1);
    expect(parsed.droppedLinks).toEqual(["n0 to n0", "n0 to ghost", "n0 to n1", "n0 to n9"]);
  });

  test("rejects fewer than two usable boxes", () => {
    const parsed = DiagramArgumentsSchema.safeParse({ nodes: [{ label: "Alone" }, {}] });

    expect(parsed.success).toBe(false);
  });
});
