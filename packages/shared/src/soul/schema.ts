export type InstructionDocuments = {
  soul: string;
  backend: string;
  delegation: string;
  skills: readonly string[];
};

export type InstructionRequest = {
  language: string;
  documents: InstructionDocuments;
  task?: string | null;
  memory?: string | null;
};
