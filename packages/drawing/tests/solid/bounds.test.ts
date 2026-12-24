import { describe, expect, test } from "bun:test";

import { BoxGeometry, Group, Mesh } from "three";

import { hasDrawableBounds } from "@ovr/drawing/solid/bounds";

function groupOfBox(width: number, height: number, depth: number): Group {
  const group = new Group();

  group.add(new Mesh(new BoxGeometry(width, height, depth)));

  return group;
}

describe("hasDrawableBounds", () => {
  test("accepts a solid and a flat piece", () => {
    expect(hasDrawableBounds(groupOfBox(10, 10, 10))).toBe(true);
    expect(hasDrawableBounds(groupOfBox(10, 0, 10))).toBe(true);
  });

  test("rejects an empty group, a zero size and an infinite size", () => {
    expect(hasDrawableBounds(new Group())).toBe(false);
    expect(hasDrawableBounds(groupOfBox(0, 0, 0))).toBe(false);
    expect(hasDrawableBounds(groupOfBox(Number.POSITIVE_INFINITY, 5, 5))).toBe(false);
  });
});
