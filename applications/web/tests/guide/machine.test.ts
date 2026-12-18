import { describe, expect, test } from "bun:test";

import { start } from "@/guide/machine";

import { createTestGuide, createTestSteps } from "@tests/guide/fixtures";

describe("guide machine", () => {
  test("starts on the first step, with no error and not done", () => {
    const [firstStep] = createTestSteps();
    const machine = start(createTestGuide());

    expect(machine.current()).toEqual(firstStep);
    expect(machine.errorId).toBeNull();
    expect(machine.done).toBe(false);
  });

  test("pass moves to the next step", () => {
    const [firstStep, secondStep] = createTestSteps();
    const machine = start(createTestGuide());

    const nextMachine = machine.pass();

    expect(nextMachine.current()).toEqual(secondStep);
    expect(nextMachine.errorId).toBeNull();
    expect(nextMachine.done).toBe(false);
    expect(machine.current()).toEqual(firstStep);
  });

  test("fail stays on the step and records the error", () => {
    const [firstStep] = createTestSteps();
    const machine = start(createTestGuide());

    const failedMachine = machine.fail("flojo");

    expect(failedMachine.current()).toEqual(firstStep);
    expect(failedMachine.errorId).toBe("flojo");
    expect(failedMachine.done).toBe(false);
    expect(machine.errorId).toBeNull();
  });

  test("fail ignores an error the step does not list", () => {
    const machine = start(createTestGuide());

    const failedMachine = machine.fail("invented");

    expect(failedMachine.errorId).toBeNull();
  });

  test("pass after fail clears the error and moves on", () => {
    const [, secondStep] = createTestSteps();
    const failedMachine = start(createTestGuide()).fail("flojo");

    const nextMachine = failedMachine.pass();

    expect(nextMachine.current()).toEqual(secondStep);
    expect(nextMachine.errorId).toBeNull();
  });

  test("back returns to the previous step and clears the error", () => {
    const [firstStep] = createTestSteps();
    const failedMachine = start(createTestGuide()).pass().fail("flojo");

    const previousMachine = failedMachine.back();

    expect(previousMachine.current()).toEqual(firstStep);
    expect(previousMachine.errorId).toBeNull();
  });

  test("back on the first step stays on the first step", () => {
    const [firstStep] = createTestSteps();
    const machine = start(createTestGuide());

    const previousMachine = machine.back();

    expect(previousMachine.current()).toEqual(firstStep);
    expect(previousMachine.done).toBe(false);
  });

  test("pass on the last step finishes the guide", () => {
    const lastStepMachine = start(createTestGuide()).pass();

    const finishedMachine = lastStepMachine.pass();

    expect(finishedMachine.done).toBe(true);
    expect(finishedMachine.current()).toBeNull();
    expect(finishedMachine.errorId).toBeNull();
  });

  test("transitions on a finished guide stay finished", () => {
    const finishedMachine = start(createTestGuide()).pass().pass();

    expect(finishedMachine.pass().done).toBe(true);
    expect(finishedMachine.fail("flojo").errorId).toBeNull();
    expect(finishedMachine.back().current()).toBeNull();
  });
});
