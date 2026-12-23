import type { Task, TaskStep } from "@ovr/contracts/guide/task";

import type { TaskMachine, TaskMachineState } from "@ovr/shared/guide/schema";

const FIRST_STEP_INDEX = 0;

export function start(task: Task): TaskMachine {
  return createMachine({ task, stepIndex: FIRST_STEP_INDEX, errorId: null, done: false });
}

export function resume(task: Task, stepIndex: number): TaskMachine {
  return createMachine({ task, stepIndex, errorId: null, done: false });
}

function createMachine(state: TaskMachineState): TaskMachine {
  return {
    task: state.task,
    stepIndex: state.stepIndex,
    current: () => currentStep(state),
    pass: () => createMachine(passStep(state)),
    fail: (errorId: string) => createMachine(failStep(state, errorId)),
    back: () => createMachine(backStep(state)),
    done: state.done,
    errorId: state.errorId,
  };
}

function currentStep(state: TaskMachineState): TaskStep | null {
  if (state.done) {
    return null;
  }

  return state.task.steps[state.stepIndex] ?? null;
}

function passStep(state: TaskMachineState): TaskMachineState {
  if (state.done) {
    return state;
  }

  const nextStepIndex = state.stepIndex + 1;

  if (nextStepIndex >= state.task.steps.length) {
    return { ...state, done: true, errorId: null };
  }

  return { ...state, stepIndex: nextStepIndex, errorId: null };
}

function failStep(state: TaskMachineState, errorId: string): TaskMachineState {
  const isKnownError = currentStep(state)?.errors.some((error) => error.id === errorId) ?? false;

  if (!isKnownError) {
    return state;
  }

  return { ...state, errorId };
}

function backStep(state: TaskMachineState): TaskMachineState {
  if (state.done) {
    return { ...state, done: false };
  }

  if (state.stepIndex === FIRST_STEP_INDEX) {
    return state;
  }

  return { ...state, stepIndex: state.stepIndex - 1, errorId: null };
}
