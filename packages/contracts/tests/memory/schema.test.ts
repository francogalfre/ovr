import { describe, expect, test } from "bun:test";

import { readMemoryRecord } from "@ovr/contracts/memory/migrate";
import { MemoryFactSchema, RememberArgumentsSchema } from "@ovr/contracts/memory/schema";

function readReason(fact: string): string | undefined {
  return RememberArgumentsSchema.safeParse({ fact }).error?.issues[0]?.message;
}

describe("remember arguments", () => {
  test("accepts 200 characters and rejects 201", () => {
    expect(readReason("a ".repeat(99) + "bc")).toBeUndefined();
    expect(readReason("a ".repeat(100) + "b")).toContain("over 200 characters");
  });

  test.each([
    ["mi clave es AIzaSyA-abcdefghijklmnop", "API keys"],
    ["AQ.Ab8RN6abcdefghij", "API keys"],
    ["sk-proj-abcdefghijklmnop", "API keys"],
    ["data:image/png;base64,iVBORw0KGgo=", "Images"],
    [`foto ${"iVBORw0KGgo".repeat(8)}`, "Encoded data"],
  ])("rejects %s", (fact, reason) => {
    expect(readReason(fact)).toContain(reason);
  });

  test("accepts ordinary facts and names the bad profile field", () => {
    const rejected = RememberArgumentsSchema.safeParse({ fact: "Cocina", level: "expert" });

    expect(readReason("Has a desk-mounted vise and a task-lamp")).toBeUndefined();
    expect(rejected.error?.issues[0]?.message).toContain("level must be");
  });
});

describe("memory reading", () => {
  const migrations = [
    {
      from: 0,
      upgrade: () => ({ version: 1, profile: {}, facts: ["Migrated"], task: null }),
    },
  ];

  test("upgrades an older record before parsing it", () => {
    expect(readMemoryRecord({ version: 0 }, migrations)).toMatchObject({
      status: "readable",
      record: { facts: ["Migrated"] },
    });
  });

  test("keeps the parts that parse and drops only the others", () => {
    const reading = readMemoryRecord({
      version: 1,
      profile: { hand: "left", level: "wizard" },
      facts: ["Has a drill", "sk-abcdefgh12345678", 3],
      task: { task: { title: "Chair" }, stepIndex: 0 },
    });

    expect(reading).toEqual({
      status: "readable",
      record: { version: 1, profile: { hand: "left" }, facts: ["Has a drill"], task: null },
    });
  });

  test("tells a newer record from an unreadable one", () => {
    expect(readMemoryRecord({ version: 2 })).toEqual({ status: "newer" });
    expect(readMemoryRecord({ version: 0 })).toEqual({ status: "unreadable" });
    expect(readMemoryRecord("memory")).toEqual({ status: "unreadable" });
  });
});

describe("card numbers", () => {
  test("rejects runs of 13 to 19 digits that pass the Luhn check", () => {
    const rejected = ["4111111111111111", "4111 1111 1111 1111", "3782-822463-10005"];

    expect(rejected.map((fact) => MemoryFactSchema.safeParse(fact).success)).toEqual([
      false,
      false,
      false,
    ]);
  });

  test("keeps other numbers", () => {
    const kept = ["4111 1111 1111 1112", "Mide 120 por 80", "Llamar al 1144445555"];

    expect(kept.map((fact) => MemoryFactSchema.safeParse(fact).success)).toEqual([
      true,
      true,
      true,
    ]);
  });
});
