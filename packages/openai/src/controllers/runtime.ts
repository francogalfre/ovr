import { NOOP_LOGGER } from "@ovr/observability/logger";

import { createLiveEvents } from "@ovr/contracts/live/events";
import type { SessionRuntime } from "@ovr/openai/controllers/schema";
import { createTranscriptGrouper } from "@ovr/openai/events/transcript";
import { OPENAI_LIVE_MODEL } from "@ovr/openai/limits";
import type { OpenAILiveSessionOptions } from "@ovr/openai/options";

export function createSessionRuntime(options: OpenAILiveSessionOptions): SessionRuntime {
  const logger = (options.logger ?? NOOP_LOGGER).withScope("openai");

  logger.info("openai.session.create", {
    model: options.model ?? OPENAI_LIVE_MODEL,
    language: options.language,
    toolNames: options.tools.map((tool) => tool.name),
    systemInstructionLength: options.systemInstruction.length,
  });

  return {
    options,
    events: createLiveEvents(),
    logger,
    groupTranscript: createTranscriptGrouper(),
    contexts: [],
    resumeContext: null,
    connection: null,
    camera: null,
    attempt: null,
    closeTimeoutId: null,
    hasReconnected: false,
    isClosing: false,
    isClosed: false,
  };
}
