import { z } from "zod";

import { StartTaskArgumentsSchema } from "@ovr/contracts/guide/task";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { start } from "@ovr/shared/guide/machine";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import { TASK_MOVES } from "@ovr/shared/tools/task";
import type { ToolDependencies } from "@ovr/copilot/tools/schema";
import { drawStep, removeStepDrawings } from "@ovr/copilot/tools/step";

const INVALID_TASK_MESSAGE =
  "Task arguments are invalid. Send a title and 2 to 12 steps, each with say.";

const INVALID_MOVE_MESSAGE = "Invalid go. Use next, back, repeat or stop.";

export const NO_TASK_MESSAGE = "No task in progress. Call start_task first.";

const STILL_DRAWING_MESSAGE =
  "The mark may not appear. Do not say it is on screen. If the user cannot see it, call next_step with go repeat.";

const UNCLEAR_STEP_MESSAGE =
  "This step or something it uses was hard to read in the picture. Ask the user to confirm it. Never fill in what is missing.";

export const NextStepArgumentsSchema = z.object({
  go: z.enum(TASK_MOVES).default("next"),
  from: z.number().int().optional().catch(undefined),
});

export async function answerStartTaskToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = StartTaskArgumentsSchema.safeParse(toolCall.arguments);

  if (!parsedArguments.success) {
    return { error: INVALID_TASK_MESSAGE };
  }

  return enterStep(toolCall.callId, start(parsedArguments.data), dependencies);
}

export async function answerNextStepToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const parsedArguments = NextStepArgumentsSchema.safeParse(toolCall.arguments);
  const machine = dependencies.taskStore.getMachine();

  if (!parsedArguments.success) {
    return { error: INVALID_MOVE_MESSAGE };
  }

  if (machine === null) {
    return { error: NO_TASK_MESSAGE };
  }

  const { go, from } = parsedArguments.data;

  if ((go === "next" || go === "back") && from !== machine.stepIndex + 1) {
    return refuseMove(machine);
  }

  if (go === "stop") {
    removeStepDrawings(dependencies.drawingStore);
    dependencies.taskStore.setMachine(null);

    return { stopped: machine.task.title };
  }

  const moves = { next: machine.pass, back: machine.back, repeat: () => machine };

  return enterStep(toolCall.callId, moves[go](), dependencies);
}

export function refuseMove(machine: TaskMachine): LiveToolOutput {
  const step = machine.stepIndex + 1;

  return {
    error: `Nothing moved. You are on step ${step}: send from ${step} to move.`,
    step,
    of: machine.task.steps.length,
    ...(machine.done ? { finished: true } : { say: machine.current()?.say ?? "" }),
  };
}

export async function enterStep(
  callId: string,
  machine: TaskMachine,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  dependencies.taskStore.setMachine(machine);

  const step = machine.current();
  const { isStillDrawing, missing } = await drawStep(callId, machine, dependencies);

  if (step === null) {
    return { finished: true, title: machine.task.title };
  }

  return {
    step: machine.stepIndex + 1,
    of: machine.task.steps.length,
    say: step.say,
    ...(step.success !== undefined && { doneWhen: step.success }),
    ...(step.confidence === "low" && { unclearStep: UNCLEAR_STEP_MESSAGE }),
    ...(missing.length > 0 && { missing }),
    ...(isStillDrawing && { drawing: STILL_DRAWING_MESSAGE }),
  };
}
