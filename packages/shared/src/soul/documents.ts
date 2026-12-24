import actingSkill from "@ovr/shared/skills/acting.md?raw";
import anchoringSkill from "@ovr/shared/skills/anchoring.md?raw";
import diagrammingSkill from "@ovr/shared/skills/diagramming.md?raw";
import findingSkill from "@ovr/shared/skills/finding.md?raw";
import guidingSkill from "@ovr/shared/skills/guiding.md?raw";
import markingSkill from "@ovr/shared/skills/marking.md?raw";
import modelingSkill from "@ovr/shared/skills/modeling.md?raw";
import rememberingSkill from "@ovr/shared/skills/remembering.md?raw";
import showingSkill from "@ovr/shared/skills/showing.md?raw";
import sketchingSkill from "@ovr/shared/skills/sketching.md?raw";
import soul from "@ovr/shared/soul/SOUL.md?raw";
import backend from "@ovr/shared/soul/backend.md?raw";
import delegation from "@ovr/shared/soul/delegation.md?raw";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";

export const INSTRUCTION_DOCUMENTS: InstructionDocuments = {
  soul,
  backend,
  delegation,
  skills: [
    markingSkill,
    showingSkill,
    sketchingSkill,
    diagrammingSkill,
    modelingSkill,
    anchoringSkill,
    findingSkill,
    guidingSkill,
    rememberingSkill,
    actingSkill,
  ],
};
