import type { Guide, GuidePart, GuideStep } from "@ovr/contracts/guide/schema";
import type { Task, TaskStep, TaskThing } from "@ovr/contracts/guide/task";

export function buildGuideTask(guide: Guide): Task {
  const parts = [...(guide.parts ?? []), ...(guide.ingredients ?? []), ...(guide.objects ?? [])];

  return {
    title: guide.title,
    items: parts.map((part) => part.label),
    steps: guide.steps.map((step) => buildTaskStep(step, parts)),
  };
}

function buildTaskStep(step: GuideStep, parts: readonly GuidePart[]): TaskStep {
  return {
    say: step.say,
    success: step.confidence === "low" ? undefined : step.success,
    confidence: step.confidence,
    errors: step.errors,
    draw: step.parts.flatMap((id) => parts.filter((part) => part.id === id).map(buildThing)),
    ["shapes"]: step.drawing?.["shapes"],
  };
}

function buildThing({ label, emoji }: GuidePart): TaskThing {
  return { name: label, emoji };
}
