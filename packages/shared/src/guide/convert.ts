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
  const usedParts = step.parts.flatMap((id) => parts.filter((part) => part.id === id));
  const isUnclear = [step, ...usedParts].some(({ confidence }) => confidence === "low");

  return {
    say: step.say,
    success: isUnclear ? undefined : step.success,
    confidence: isUnclear ? "low" : undefined,
    errors: step.errors,
    draw: usedParts.map(buildThing),
    ["shapes"]: step.drawing?.["shapes"],
  };
}

function buildThing({ label, emoji }: GuidePart): TaskThing {
  return { name: label, emoji };
}
