import type { Guide, GuideStep } from "@ovr/contracts/guide/schema";

import type { GuideMachine, GuideMachineState } from "@/guide/schema";

const FIRST_STEP_INDEX = 0;

export function start(guide: Guide): GuideMachine {
  return createMachine({
    guide,
    stepIndex: FIRST_STEP_INDEX,
    errorId: null,
    done: false,
  });
}

function createMachine(state: GuideMachineState): GuideMachine {
  return {
    current: () => currentStep(state),
    pass: () => createMachine(passStep(state)),
    fail: (errorId: string) => createMachine(failStep(state, errorId)),
    back: () => createMachine(backStep(state)),
    done: state.done,
    errorId: state.errorId,
  };
}

function currentStep(state: GuideMachineState): GuideStep | null {
  if (state.done) {
    return null;
  }

  return state.guide.steps[state.stepIndex] ?? null;
}

function passStep(state: GuideMachineState): GuideMachineState {
  if (state.done) {
    return state;
  }

  const nextStepIndex = state.stepIndex + 1;
  if (nextStepIndex >= state.guide.steps.length) {
    return { ...state, done: true, errorId: null };
  }

  return { ...state, stepIndex: nextStepIndex, errorId: null };
}

function failStep(state: GuideMachineState, errorId: string): GuideMachineState {
  if (!hasCurrentStepError(state, errorId)) {
    return state;
  }

  return { ...state, errorId };
}

function hasCurrentStepError(state: GuideMachineState, errorId: string): boolean {
  const step = currentStep(state);

  return step?.errors.some((error) => error.id === errorId) ?? false;
}

function backStep(state: GuideMachineState): GuideMachineState {
  if (state.done || state.stepIndex === FIRST_STEP_INDEX) {
    return state;
  }

  return { ...state, stepIndex: state.stepIndex - 1, errorId: null };
}
