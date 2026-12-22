import type { Task, TaskStep } from "@ovr/contracts/guide/task";

export type TaskMachineState = {
  task: Task;
  stepIndex: number;
  errorId: string | null;
  done: boolean;
};

export type TaskMachine = {
  task: Task;
  stepIndex: number;
  current: () => TaskStep | null;
  pass: () => TaskMachine;
  fail: (errorId: string) => TaskMachine;
  back: () => TaskMachine;
  done: boolean;
  errorId: string | null;
};
