import { DEBUG_QUERY_PARAMETER, DEBUG_QUERY_VALUE } from "@/debug/limits";

export function isDebugRequested(search: string): boolean {
  const parameters = new URLSearchParams(search);

  return parameters.get(DEBUG_QUERY_PARAMETER) === DEBUG_QUERY_VALUE;
}
