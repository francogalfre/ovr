import { z } from "zod";

import type { CheckFrame } from "@ovr/drawing/frame/schema";
import type { LiveToolCall, LiveToolOutput } from "@ovr/contracts/live/contract";
import { OVERLAY_CAPTURE_WIDTH_IN_PIXELS } from "@ovr/contracts/overlay/limits";
import type { GuideStepError } from "@ovr/contracts/guide/schema";
import type { TaskStep } from "@ovr/contracts/guide/task";
import type { StepCheck, StepCheckInput } from "@ovr/live/check/schema";
import type { TaskMachine } from "@ovr/shared/guide/schema";
import { takeFrame } from "@ovr/drawing/frame/take";
import { isProblemVisible, markProblem, removeCheckMarks } from "@ovr/copilot/tools/mark";
import type { CheckAttempt, ToolDependencies } from "@ovr/copilot/tools/schema";
import { enterStep, NO_TASK_MESSAGE, refuseMove } from "@ovr/copilot/tools/task";

const NO_CONDITION_REASON = "this step has nothing to check on camera";

const NO_CONDITION_ADVICE = "Ask the user if it is done. If so, call next_step.";

const UNCERTAIN_ADVICE = "Do not move on. Ask the user, or ask for a better view.";

const FAIL_ADVICE = "Not done. Say what is wrong and how to fix it.";

const UNMARKED_FAIL_ADVICE =
  "Not done, and nothing is marked on screen. Say what is wrong, where it is and how to fix it.";

const STALE_CHECK_OUTPUT = {
  check: "discarded",
  reason: "The task or the camera changed while checking. Nothing moved or was drawn.",
};

const StepOutputSchema = z.record(z.string(), z.json());

const CheckArgumentsSchema = z.object({ from: z.number().int().optional().catch(undefined) });

export async function answerCheckStepToolCall(
  toolCall: LiveToolCall,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const machine = dependencies.taskStore.getMachine();

  if (machine === null) {
    return { error: NO_TASK_MESSAGE };
  }

  const from = CheckArgumentsSchema.parse(toolCall.arguments).from;

  if (from !== machine.stepIndex + 1) {
    return refuseMove(machine);
  }

  const step = machine.current();

  if (step === null) {
    return { finished: true, title: machine.task.title };
  }

  removeCheckMarks(dependencies.drawingStore);

  if (step.success === undefined) {
    return {
      check: "none",
      step: from,
      reason: NO_CONDITION_REASON,
      advice: NO_CONDITION_ADVICE,
    };
  }

  const attempt = { callId: toolCall.callId, machine, step, success: step.success };

  return checkOnFrame(attempt, dependencies);
}

async function checkOnFrame(
  attempt: CheckAttempt,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  const isRelevant = watchRelevance(dependencies);
  const frame = await takeFrame(dependencies, OVERLAY_CAPTURE_WIDTH_IN_PIXELS);

  if ("reason" in frame) {
    return reportUncertain(attempt.machine, frame.reason, "");
  }

  const check = await dependencies.checkStep(buildCheckInput(attempt, frame, dependencies));

  if (!isRelevant()) {
    return STALE_CHECK_OUTPUT;
  }

  return applyCheck(check, attempt, frame, dependencies);
}

function watchRelevance(dependencies: ToolDependencies): () => boolean {
  const isLatestCheck = dependencies.taskStore.beginCheck();
  const cameraSource = dependencies.readCameraSource();

  return () =>
    isLatestCheck() &&
    dependencies.isCurrentSession() &&
    dependencies.isSameCamera() &&
    dependencies.readCameraSource() === cameraSource;
}

function buildCheckInput(
  { step, success }: CheckAttempt,
  { image }: CheckFrame,
  { provider, apiKey }: ToolDependencies,
): StepCheckInput {
  return { provider, apiKey, image, say: step.say, success, errors: step.errors };
}

async function applyCheck(
  check: StepCheck,
  attempt: CheckAttempt,
  frame: CheckFrame,
  dependencies: ToolDependencies,
): Promise<LiveToolOutput> {
  if (check.decision === "uncertain") {
    return reportUncertain(attempt.machine, check.reason, check.explanation);
  }

  if (check.decision === "fail") {
    return keepStep(check, attempt, frame, dependencies);
  }

  const entered = await enterStep(attempt.callId, attempt.machine.pass(), dependencies);

  return {
    check: check.decision,
    explanation: check.explanation,
    ...StepOutputSchema.parse(entered),
  };
}

function keepStep(
  check: Extract<StepCheck, { decision: "fail" }>,
  { callId, machine, step }: CheckAttempt,
  { reference }: CheckFrame,
  dependencies: ToolDependencies,
): LiveToolOutput {
  const { errorId, region, label, explanation } = check;
  const known = findKnownError(step, errorId);

  if (known !== null) {
    dependencies.taskStore.recordFailure(known.id);
  }

  const isMarked = region !== null && isProblemVisible(region, dependencies);

  if (isMarked) {
    markProblem({ drawingStore: dependencies.drawingStore, callId, region, label, reference });
  }

  return {
    check: check.decision,
    step: machine.stepIndex + 1,
    explanation,
    marked: isMarked,
    advice: isMarked ? FAIL_ADVICE : UNMARKED_FAIL_ADVICE,
    ...(known !== null && { errorId: known.id, fix: known.say }),
  };
}

function findKnownError(step: TaskStep, errorId: string | null): GuideStepError | null {
  return step.errors.find((error) => error.id === errorId) ?? null;
}

function reportUncertain(
  machine: TaskMachine,
  reason: string,
  explanation: string,
): LiveToolOutput {
  return {
    check: "uncertain",
    step: machine.stepIndex + 1,
    reason,
    advice: UNCERTAIN_ADVICE,
    ...(explanation !== "" && { explanation }),
  };
}
