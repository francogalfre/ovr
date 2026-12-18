import { EdgeEnvironmentSchema } from "@/environment/schema";
import type { EdgeEnvironment } from "@/environment/schema";

export function readEdgeEnvironment(bindings: Record<string, string>): EdgeEnvironment {
  return EdgeEnvironmentSchema.parse(bindings);
}
