import type { InstructionRequest } from "@ovr/shared/soul/schema";

const SECTION_SEPARATOR = "\n\n";

export function buildDirectInstruction(request: InstructionRequest): string {
  const { soul, skills } = request.documents;

  return joinSections([soul, ...skills, buildLanguageSection(request.language)]);
}

export function buildVoiceInstruction(request: InstructionRequest): string {
  const { soul, delegation } = request.documents;

  return joinSections([soul, delegation, buildLanguageSection(request.language)]);
}

export function buildBackendInstruction(request: InstructionRequest): string {
  const { backend, skills } = request.documents;

  return joinSections([backend, ...skills, buildLanguageSection(request.language)]);
}

function buildLanguageSection(language: string): string {
  return `# Language\n\nThe user's device is set to "${language}". Start in that language and follow the user when they speak another one.`;
}

function joinSections(sections: readonly string[]): string {
  return sections.map((section) => section.trim()).join(SECTION_SEPARATOR);
}
