import type { LiveSessionFactoryOptions } from "@ovr/live/session/factory";
import type { Logger } from "@ovr/observability/schema";
import { OVR_TOOL_DEFINITIONS } from "@ovr/shared/tools/catalog";
import {
  buildBackendInstruction,
  buildDirectInstruction,
  buildVoiceInstruction,
} from "@ovr/shared/soul/instructions";
import type { InstructionDocuments } from "@ovr/shared/soul/schema";
import type { SessionSettings } from "@ovr/copilot/session/schema";

export function buildSessionOptions(
  settings: SessionSettings,
  documents: InstructionDocuments,
  logger: Logger,
  task: string | null,
  memory: string | null = null,
): LiveSessionFactoryOptions {
  const request = { language: settings.language, documents, task, memory };
  const systemInstruction =
    settings.provider === "openai"
      ? buildVoiceInstruction(request)
      : buildDirectInstruction(request);

  return {
    provider: settings.provider,
    apiKey: settings.apiKey,
    language: settings.language,
    systemInstruction,
    backendInstruction: buildBackendInstruction(request),
    tools: OVR_TOOL_DEFINITIONS,
    logger,
  };
}
