import type { GuideStepError } from "@ovr/contracts/guide/schema";
import { MINIMUM_CHECK_CONFIDENCE } from "@ovr/live/check/limits";
import { ModelCheckSchema } from "@ovr/live/check/schema";
import type { ModelCheck, ProblemRegion, StepCheck } from "@ovr/live/check/schema";

const LOW_CONFIDENCE_REASON = "not sure enough from this view";

const UNSURE_REASON = "the view does not show it clearly";

export function parseCheckAnswer(answerText: string, errors: readonly GuideStepError[]): StepCheck {
  const answer = readModelCheck(answerText);
  const { decision, explanation, confidence } = answer;

  if (decision === "uncertain") {
    return { decision, explanation, reason: UNSURE_REASON };
  }

  if (confidence < MINIMUM_CHECK_CONFIDENCE) {
    return { decision: "uncertain", explanation, reason: LOW_CONFIDENCE_REASON };
  }

  if (decision === "pass") {
    return { decision, explanation };
  }

  return buildFailure(answer, errors);
}

function readModelCheck(answerText: string): ModelCheck {
  try {
    return ModelCheckSchema.parse(JSON.parse(answerText));
  } catch (error) {
    throw new Error("Step check answer is malformed", { cause: error });
  }
}

function buildFailure(answer: ModelCheck, errors: readonly GuideStepError[]): StepCheck {
  const known = errors.find((error) => error.id === answer.errorId);

  return {
    decision: "fail",
    explanation: answer.explanation,
    label: answer.label,
    errorId: known?.id ?? null,
    region: selectRegion(answer),
  };
}

function selectRegion({ box, point }: ModelCheck): ProblemRegion | null {
  if (box !== undefined) {
    return { kind: "box", box };
  }

  return point === undefined ? null : { kind: "point", point };
}
