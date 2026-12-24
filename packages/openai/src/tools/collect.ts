import { z } from "zod";

import type { JsonObject } from "@ovr/contracts/live/contract";
import type { OutputItem, ResponseEvent } from "@ovr/openai/events/schema";
import type { ToolCollection } from "@ovr/openai/tools/schema";

const ToolArgumentsSchema = z.record(z.string(), z.json());

const MALFORMED_ARGUMENTS_MESSAGE = "The tool call arguments are not valid JSON";

export function collectResponseEvent(
  collection: ToolCollection,
  delegationId: string,
  event: ResponseEvent,
): void {
  switch (event.type) {
    case "response.created":
      collection.toolCalls.startResponse(delegationId, event.response.id);
      return;
    case "response.completed":
      collection.toolCalls.finishResponse(event.response.id);
      return;
    case "response.failed":
    case "response.incomplete":
      collection.logger.warn("openai.response.unfinished", { type: event.type });
      collection.toolCalls.dropResponse(event.response.id);
      return;
    case "error":
      collection.logger.warn("openai.response.error", { code: event.code ?? "" });
      return;
    case "response.output_item.done":
      collectFunctionCall(collection, delegationId, event.item);
  }
}

function collectFunctionCall(
  collection: ToolCollection,
  delegationId: string,
  outputItem: OutputItem,
): void {
  const { type, call_id: callId, name } = outputItem;

  if (type !== "function_call" || callId === undefined || name === undefined) {
    return;
  }

  collection.toolCalls.addCall(delegationId, callId);
  collection.logger.info("openai.function_call", { callId, name });
  const toolArguments = parseToolArguments(outputItem.arguments ?? "");

  if (toolArguments === null) {
    collection.logger.warn("openai.function_call.malformed", { callId, name });
    collection.respond(callId, { error: MALFORMED_ARGUMENTS_MESSAGE });
    return;
  }

  collection.emit({ callId, name, arguments: toolArguments });
}

function parseToolArguments(serializedArguments: string): JsonObject | null {
  if (serializedArguments.length === 0) {
    return {};
  }

  try {
    return ToolArgumentsSchema.parse(JSON.parse(serializedArguments));
  } catch {
    return null;
  }
}
