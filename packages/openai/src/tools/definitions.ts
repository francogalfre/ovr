import type { JsonObject, LiveToolDefinition } from "@ovr/contracts/live/contract";

export function buildFunctionTool(definition: LiveToolDefinition): JsonObject {
  return {
    type: "function",
    name: definition.name,
    description: definition.description,
    parameters: definition.parameters,
    strict: false,
  };
}
