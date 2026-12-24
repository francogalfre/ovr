import type { MemoryProfile } from "@ovr/contracts/memory/schema";

export type MemoryLanguageMessages = {
  title: string;
  summary: string;
  remember: string;
  kept: string;
  failed: string;
  eraseFailed: string;
  unread: string;
  erasing: string;
  confirmHint: string;
  profile: string;
  facts: string;
  task: string;
  nothing: string;
  level: string;
  hand: string;
  units: string;
  values: Record<MemoryProfileChoice, string>;
  step: (step: number, count: number) => string;
  remove: string;
  erase: string;
  confirm: string;
  erased: string;
  close: string;
};

export type MemoryProfileChoice = NonNullable<MemoryProfile[keyof MemoryProfile]>;
