import type { Guide, GuideStep } from "@ovr/contracts/guide/schema";

export type GuideMachineState = {
  guide: Guide;
  stepIndex: number;
  errorId: string | null;
  done: boolean;
};

export type GuideMachine = {
  current: () => GuideStep | null;
  pass: () => GuideMachine;
  fail: (errorId: string) => GuideMachine;
  back: () => GuideMachine;
  done: boolean;
  errorId: string | null;
};
